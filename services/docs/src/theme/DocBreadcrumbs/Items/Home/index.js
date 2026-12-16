/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { translate } from '@docusaurus/Translate';
import IconHome from '@theme/Icon/Home';
import styles from './styles.module.css';
// Ejected from @docusaurus/theme-classic. The home of the docs is the
// GraphQL Armor page of escape.tech, served without a trailing slash: link to
// the base URL without its trailing slash, with a plain anchor so neither
// trailingSlash: true nor the client router rewrites it.
export default function HomeBreadcrumbItem() {
  const { siteConfig } = useDocusaurusContext();
  const homeHref = siteConfig.baseUrl.replace(/\/+$/, '') || '/';
  return (
    <li className="breadcrumbs__item">
      <a
        aria-label={translate({
          id: 'theme.docs.breadcrumbs.home',
          message: 'Home page',
          description: 'The ARIA label for the home page in the breadcrumbs',
        })}
        className="breadcrumbs__link"
        href={homeHref}
      >
        <IconHome className={styles.breadcrumbHomeIcon} />
      </a>
    </li>
  );
}
