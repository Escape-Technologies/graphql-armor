import type { Plugin } from '@envelop/types';
import { assertSingleExecutionValue, createTestkit } from '@envelop/testing';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { describe, expect, it } from '@jest/globals';
import { getIntrospectionQuery } from 'graphql';

import { costLimitPlugin } from '../src/index';

// test checking if the plugin inherits the context correctly
const _test_0: Plugin = costLimitPlugin();
const _test_1: Plugin<{ my: 'ctx' }> = costLimitPlugin();

const typeDefinitions = `
  type Book {
    title: String
    author: String
  }

  type Query {
    books(first: Int, last: Int): [Book]
    getBook(title: String): Book
  }
`;

const books = [
  {
    title: 'The Awakening',
    author: 'Kate Chopin',
  },
  {
    title: 'City of Glass',
    author: 'Paul Auster',
  },
];

const resolvers = {
  Query: {
    books: (_: any, { first, last }: { first?: number; last?: number }) => {
      if (first !== undefined) {
        return books.slice(0, first);
      }
      if (last !== undefined) {
        return books.slice(-last);
      }
      return books;
    },
    getBook: (_: any, { title }: { title: string }) => books.find((book) => book.title === title),
  },
};

export const schema = makeExecutableSchema({
  resolvers: [resolvers],
  typeDefs: [typeDefinitions],
});

describe('costLimitPlugin', () => {
  it('should be defined', () => {
    expect(costLimitPlugin).toBeDefined();

    const t0 = costLimitPlugin();
    const t1 = costLimitPlugin({});
    const t2 = costLimitPlugin({ maxCost: 6000 });
  });

  const query = `query {
    books {
      title
      author
    }
  }`;

  it('should work for default query', async () => {
    const testkit = createTestkit([], schema);
    const result = await testkit.execute(query);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeUndefined();
    expect(result.data).toEqual({ books: books });
  });

  it('should limit cost', async () => {
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: 10,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(query);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      'Syntax Error: Query Cost limit of 10 exceeded, found 12.',
    ]);
  });

  it('should limit cost for query named `__schema`', async () => {
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: 10,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query __schema {
      books {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      'Syntax Error: Query Cost limit of 10 exceeded, found 12.',
    ]);
  });

  it('should limit cost for fragment named `__schema`', async () => {
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: 10,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query  {
      ...__schema
    }

    fragment __schema on Query {
      books {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      'Syntax Error: Query Cost limit of 10 exceeded, found 58.',
    ]);
  });

  it('should allow introspection', async () => {
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: 10,
          objectCost: 1,
          scalarCost: 1,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const x = getIntrospectionQuery();
    const result = await testkit.execute(getIntrospectionQuery());

    assertSingleExecutionValue(result);
    expect(result.errors).toBeUndefined();
    expect(result.data?.__schema).toBeDefined();
  });

  it('should support fragment', async () => {
    const maxCost = 57;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query {
      ...BookFragment
    }

    fragment BookFragment on Query {
      books {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      `Syntax Error: Query Cost limit of ${maxCost} exceeded, found ${maxCost + 1}.`,
    ]);
  });

  it('should flatten fragments', async () => {
    const maxCost = 57;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          flattenFragments: true,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query {
      ...BookFragment
    }

    fragment BookFragment on Query {
      books {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeUndefined();
  });

  it('should reject flattened fragments if the maxCost limit is exceeded', async () => {
    const maxCost = 5;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          flattenFragments: true,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query {
      ...BookFragment
    }

    fragment BookFragment on Query {
      books {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      `Syntax Error: Query Cost limit of ${maxCost} exceeded, found 30.`,
    ]);
  });

  describe('repeated fragment spreads', () => {
    const costOf = async (flattenFragments: boolean, query: string) => {
      const testkit = createTestkit(
        [
          costLimitPlugin({
            maxCost: 0,
            objectCost: 0.5,
            scalarCost: 2,
            depthCostFactor: 1.5,
            flattenFragments,
            ignoreIntrospection: true,
          }),
        ],
        schema,
      );
      const result = await testkit.execute(query);
      assertSingleExecutionValue(result);
      const match = result.errors?.[0]?.message.match(/found ([\d.]+)\./);
      return Number(match?.[1]);
    };

    const single = `query { ...F } fragment F on Query { __typename }`;
    const repeated = `query { ...F ...F } fragment F on Query { __typename }`;

    it('should cost a repeated spread like the first one when flattening fragments', async () => {
      const once = await costOf(true, single);
      const twice = await costOf(true, repeated);
      expect(once).toBe(5.5);
      expect(twice).toBe(once * 2);
      expect(twice).toBe(11);
    });

    it('should apply depthCostFactor consistently to repeated spreads when not flattening', async () => {
      const once = await costOf(false, single);
      const twice = await costOf(false, repeated);
      expect(once).toBe(7.25);
      expect(twice).toBe(once * 2);
    });
  });

  it('should not crash on recursive fragment', async () => {
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: 50,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`query {
        ...A
      }

      fragment A on Query {
        ...B
      }

      fragment B on Query {
        ...A
      }
    `);
    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toContain('Cannot spread fragment "A" within itself via "B".');
  });

  it('rejects with a generic error message when exposeLimits is false', async () => {
    const maxCost = 10;
    const customMessage = 'Custom error message.';
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          exposeLimits: false,
          errorMessage: customMessage,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(query);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([`Syntax Error: ${customMessage}`]);
  });

  it('rejects with detailed error message when exposeLimits is true', async () => {
    const maxCost = 10;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          exposeLimits: true,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 2,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(query);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      `Syntax Error: Query Cost limit of ${maxCost} exceeded, found 12.`,
    ]);
  });

  it('supports pagination using first or last', async () => {
    const maxCost = 20;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 1.5,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query {
      firstBooks: books(first: 1) {
        title
        author
      }
      
      lastBooks: books(last: 1) {
        title
        author
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeUndefined();
  });

  it('rejects pagination using first or last when cost limit is exceeded', async () => {
    const maxCost = 57;
    const testkit = createTestkit(
      [
        costLimitPlugin({
          maxCost: maxCost,
          objectCost: 4,
          scalarCost: 2,
          depthCostFactor: 1.5,
          ignoreIntrospection: true,
        }),
      ],
      schema,
    );
    const result = await testkit.execute(`
    query {
      firstBooks: books(first: 2) {
        title
        author
      }
      ...BookFragmentLast3

      fragment BookFragmentLast3 on Query {
        books(last: 3) {
          title
          author
        }
      }
    }
    `);

    assertSingleExecutionValue(result);
    expect(result.errors).toBeDefined();
    expect(result.errors?.map((error) => error.message)).toEqual([
      `Syntax Error: Query Cost limit of ${maxCost} exceeded, found 77.`,
    ]);
  });
});
