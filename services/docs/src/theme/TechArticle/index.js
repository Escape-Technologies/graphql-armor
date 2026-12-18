import React from 'react';
import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { articleNode } from '../../seo/contract';

// One TechArticle in the raw HTML of every docs page, referring to the
// organization and the site of escape.tech by @id.
export default function TechArticle({ title, description, permalink, lastUpdatedAt }) {
  const { siteConfig } = useDocusaurusContext();
  if (!title || !permalink) {
    return null;
  }
  const node = articleNode({
    title,
    description,
    url: `${siteConfig.url}${permalink}`,
    lastUpdatedAt,
    locale: siteConfig.i18n.defaultLocale,
  });
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(node)}</script>
    </Head>
  );
}
