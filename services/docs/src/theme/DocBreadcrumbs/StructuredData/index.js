import React from 'react';
import Head from '@docusaurus/Head';
import { useBreadcrumbsStructuredData } from '@docusaurus/plugin-content-docs/client';
import { breadcrumbList } from '../../../seo/contract';

export default function DocBreadcrumbsStructuredData({ breadcrumbs }) {
  const structuredData = breadcrumbList(useBreadcrumbsStructuredData({ breadcrumbs }));
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
    </Head>
  );
}
