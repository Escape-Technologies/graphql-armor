import type { Plugin } from '@envelop/core';
import type { GraphQLArmorCallbackConfiguration } from '@escape.tech/graphql-armor-types';
import {
  FieldNode,
  FragmentDefinitionNode,
  FragmentSpreadNode,
  GraphQLError,
  InlineFragmentNode,
  Kind,
  OperationDefinitionNode,
  ValidationContext,
} from 'graphql';

export type CostLimitOptions = {
  /**
   * Cost allowed.
   * @default 5000
   */
  maxCost?: number;
  /**
   * Static cost of an object.
   * @default 2
   */
  objectCost?: number;
  /**
   * Static cost of a field.
   * @default 1
   */
  scalarCost?: number;
  /**
   * Factorial applied to nested operator.
   * @default 1.5
   */
  depthCostFactor?: number;
  /**
   * Flatten frament spreads and inline framents for the cost calculation.
   * @default false
   */
  flattenFragments?: boolean;
  /**
   * Ignore the cost of introspection queries.
   * @default true
   */
  ignoreIntrospection?: boolean;
  /**
   * @deprecated No longer has any effect on the computed cost. Use {@link CostLimitOptions.depthCostFactor} instead.
   * @default 1000
   */
  fragmentRecursionCost?: number;
  /**
   * If this is set to `true`, details about the configured limit are included in the GraphQLError message when errors occur.
   *
   * When set to `false` {@link CostLimitOptions.errorMessage} is used as the GraphQLError message.
   * @default true
   */
  exposeLimits?: boolean;
  /**
   * The error message used when {@link CostLimitOptions.exposeLimits} is set to `false`.
   * @default 'Query validation error.'
   */
  errorMessage?: string;
} & GraphQLArmorCallbackConfiguration;

const costLimitDefaultOptions: Required<CostLimitOptions> = {
  maxCost: 5000,
  objectCost: 2,
  scalarCost: 1,
  depthCostFactor: 1.5,
  flattenFragments: false,
  fragmentRecursionCost: 1000,
  ignoreIntrospection: true,
  exposeLimits: true,
  errorMessage: 'Query validation error.',
  onAccept: [],
  onReject: [],
  propagateOnRejection: true,
};

class CostLimitVisitor {
  public readonly OperationDefinition: Record<string, any>;

  private readonly context: ValidationContext;
  private readonly config: Required<CostLimitOptions>;
  private readonly visitedFragments: Map<string, number>;

  constructor(context: ValidationContext, options?: CostLimitOptions) {
    this.context = context;
    this.config = Object.assign(
      {},
      costLimitDefaultOptions,
      ...Object.entries(options ?? {}).map(([k, v]) => (v === undefined ? {} : { [k]: v })),
    );
    this.visitedFragments = new Map();

    this.OperationDefinition = {
      enter: this.onOperationDefinitionEnter.bind(this),
    };
  }

  onOperationDefinitionEnter(operation: OperationDefinitionNode): void {
    const complexity = this.computeComplexity(operation);

    if (complexity > this.config.maxCost) {
      const message = this.config.exposeLimits
        ? `Query Cost limit of ${this.config.maxCost} exceeded, found ${complexity}.`
        : this.config.errorMessage;
      const err = new GraphQLError(`Syntax Error: ${message}`);

      for (const handler of this.config.onReject) {
        handler(this.context, err);
      }

      if (this.config.propagateOnRejection) {
        throw err;
      }
    } else {
      for (const handler of this.config.onAccept) {
        handler(this.context, { n: complexity });
      }
    }
  }

  private computeComplexity(
    node: FieldNode | FragmentDefinitionNode | InlineFragmentNode | OperationDefinitionNode | FragmentSpreadNode,
    depth = 0,
  ): number {
    if (
      this.config.ignoreIntrospection &&
      'name' in node &&
      node.name?.value === '__schema' &&
      node.kind === Kind.FIELD
    ) {
      return 0;
    }

    if (node.kind === Kind.OPERATION_DEFINITION) {
      return node.selectionSet.selections.reduce((v, child) => v + this.computeComplexity(child, depth + 1), 0);
    }

    let cost = this.config.scalarCost;
    if ('selectionSet' in node && node.selectionSet) {
      cost = this.config.objectCost;

      let setMultiplier = 1;
      if ('arguments' in node && node.arguments) {
        for (const arg of node.arguments) {
          if (arg.name.value === 'first' || arg.name.value === 'last') {
            if (arg.value.kind === 'IntValue') {
              setMultiplier = Math.max(parseInt(arg.value.value, 10) ?? 1, setMultiplier);
            }
            break;
          }
        }
      }

      for (const child of node.selectionSet.selections) {
        if (
          this.config.flattenFragments &&
          (child.kind === Kind.INLINE_FRAGMENT || child.kind === Kind.FRAGMENT_SPREAD)
        ) {
          cost += this.computeComplexity(child, depth);
        } else {
          cost += this.config.depthCostFactor * this.computeComplexity(child, depth + 1);
        }
      }
      // Apply setMultiplier to the total cost of current node and its children
      cost *= setMultiplier;
    } else if (node.kind === Kind.FRAGMENT_SPREAD) {
      if (this.visitedFragments.has(node.name.value)) {
        const visitCost = this.visitedFragments.get(node.name.value) ?? 0;
        return cost + (this.config.flattenFragments ? visitCost : this.config.depthCostFactor * visitCost);
      } else {
        this.visitedFragments.set(node.name.value, -1);
      }
      const fragment = this.context.getFragment(node.name.value);
      if (fragment) {
        let fragmentCost;
        if (this.config.flattenFragments) {
          fragmentCost = this.computeComplexity(fragment, depth);
          cost += fragmentCost;
        } else {
          fragmentCost = this.computeComplexity(fragment, depth + 1);
          cost += this.config.depthCostFactor * fragmentCost;
        }
        if (this.visitedFragments.get(node.name.value) === -1) {
          this.visitedFragments.set(node.name.value, fragmentCost);
        }
      }
    }
    return cost;
  }
}

/**
 * Limit the complexity of a GraphQL document.
 *
 * Use with `@graphql/graphql-js`.
 */
export const costLimitRule = (options?: CostLimitOptions) => (context: ValidationContext) =>
  new CostLimitVisitor(context, options);

/**
 * Limit the complexity of a GraphQL document.
 *
 * Use with `@envelop/core` from `@the-guild-org`.
 */
export const costLimitPlugin = <PluginContext extends Record<string, any> = {}>(
  options?: CostLimitOptions,
): Plugin<PluginContext> => {
  return {
    onValidate({ addValidationRule }: any) {
      addValidationRule(costLimitRule(options));
    },
  };
};
