import React from 'react';
import Original from '@theme-original/DocCategoryGeneratedIndexPage';
import TechArticle from '@theme/TechArticle';

// A generated category index is a docs page too: the same article node, with
// no date, because the index shows no last-update line.
export default function DocCategoryGeneratedIndexPageWrapper(props) {
  const page = props.categoryGeneratedIndex;
  return (
    <>
      <TechArticle title={page.title} description={page.description} permalink={page.permalink} />
      <Original {...props} />
    </>
  );
}
