import React from 'react';
import Metadata from '@theme-original/DocItem/Metadata';
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import TechArticle from '@theme/TechArticle';

export default function DocItemMetadataWrapper(props) {
  const { metadata } = useDoc();
  return (
    <>
      <Metadata {...props} />
      <TechArticle
        title={metadata.title}
        description={metadata.description}
        permalink={metadata.permalink}
        lastUpdatedAt={metadata.lastUpdatedAt}
      />
    </>
  );
}
