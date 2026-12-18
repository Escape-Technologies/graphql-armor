import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const {
  ORGANIZATION_ID,
  WEBSITE_ID,
  articleNode,
  breadcrumbList,
  docsSitemapItems,
} = require('../src/seo/contract.js');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('TechArticle refers to both entities and dates the update the page shows', () => {
  const node = articleNode({
    title: 'Cost limit',
    description: 'Limit the complexity of a GraphQL document.',
    url: 'https://escape.tech/graphql-armor/docs/plugins/cost-limit',
    lastUpdatedAt: Date.UTC(2026, 11, 16),
    locale: 'en',
  });
  assert.equal(node['@type'], 'TechArticle');
  assert.equal(node['@id'], 'https://escape.tech/graphql-armor/docs/plugins/cost-limit/#article');
  assert.equal(node.url, 'https://escape.tech/graphql-armor/docs/plugins/cost-limit/');
  assert.equal(node.mainEntityOfPage, node.url);
  assert.equal(node.dateModified, '2026-12-16');
  assert.equal(node.datePublished, undefined);
  assert.deepEqual(node.author, { '@id': ORGANIZATION_ID });
  assert.deepEqual(node.publisher, { '@id': ORGANIZATION_ID });
  assert.deepEqual(node.isPartOf, { '@id': WEBSITE_ID });
});

test('a page with no update instant writes no date', () => {
  const node = articleNode({
    title: 'Plugins',
    url: 'https://escape.tech/graphql-armor/docs/category/plugins/',
  });
  assert.equal(node.dateModified, undefined);
  assert.equal(node.datePublished, undefined);
  assert.deepEqual(node.isPartOf, { '@id': WEBSITE_ID });
});

test('sitemap keeps docs pages, drops the alias root and pages outside the docs', () => {
  const items = docsSitemapItems(
    [
      { url: 'https://escape.tech/graphql-armor/', lastmod: '2026-12-01' },
      { url: 'https://escape.tech/graphql-armor/docs/', lastmod: '2026-12-01' },
      { url: 'https://escape.tech/graphql-armor/markdown-page', lastmod: '2026-12-01' },
      { url: 'https://other.example/graphql-armor/docs/getting-started/', lastmod: '2026-12-01' },
      { url: 'https://escape.tech/graphql-armor/docs/getting-started', lastmod: '2026-12-16T00:00:00.000Z' },
      { url: 'https://escape.tech/graphql-armor/docs/category/plugins/', lastmod: null },
    ],
    '2026-12-18',
  );
  assert.deepEqual(
    items.map((item) => item.url),
    [
      'https://escape.tech/graphql-armor/docs/getting-started/',
      'https://escape.tech/graphql-armor/docs/category/plugins/',
    ],
  );
  assert.deepEqual(
    items.map((item) => item.lastmod),
    ['2026-12-16', '2026-12-18'],
  );
});

test('breadcrumb items use the trailing slash of the visible links', () => {
  const list = breadcrumbList({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { position: 5, name: 'Plugins', item: 'https://escape.tech/graphql-armor/docs/category/plugins' },
      { position: 9, name: 'Cost limit', item: 'https://escape.tech/graphql-armor/docs/plugins/cost-limit' },
    ],
  });
  assert.deepEqual(
    list.itemListElement.map((item) => [item.position, item.item]),
    [
      [1, 'https://escape.tech/graphql-armor/docs/category/plugins/'],
      [2, 'https://escape.tech/graphql-armor/docs/plugins/cost-limit/'],
    ],
  );
});

const build = path.join(__dirname, '..', 'build');

test('the docs build serves the sitemap and the article head', () => {
  const sitemapPath = path.join(build, 'docs', 'sitemap.xml');
  const pagePath = path.join(build, 'docs', 'getting-started', 'index.html');
  const categoryPath = path.join(build, 'docs', 'category', 'plugins', 'index.html');
  assert.equal(fs.existsSync(sitemapPath), true, `${sitemapPath} missing; run yarn workspace docs build`);
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const lastmods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((match) => match[1]);
  assert.ok(locs.length > 0);
  assert.equal(lastmods.length, locs.length);
  for (const loc of locs) {
    assert.match(loc, /^https:\/\/escape\.tech\/graphql-armor\/docs\/.+/);
    assert.ok(loc.endsWith('/'));
    assert.notEqual(loc, 'https://escape.tech/graphql-armor/docs/');
  }
  for (const day of lastmods) assert.match(day, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(locs.includes('https://escape.tech/graphql-armor/docs/getting-started/'));

  const html = fs.readFileSync(pagePath, 'utf8');
  assert.match(html, /<meta name="build-sha" content="[0-9a-f]{40}">/);
  assert.match(html, /property="og:image" content="https:\/\/escape\.tech\/graphql-armor\/img\/banner\.png"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /rel="canonical" href="https:\/\/escape\.tech\/graphql-armor\/docs\/getting-started\/"/);
  assert.match(html, /aria-label="Breadcrumb"/);
  assert.match(html, /"@type":"TechArticle"/);
  assert.match(html, new RegExp(ORGANIZATION_ID.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(html, new RegExp(WEBSITE_ID.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  const modified = html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/);
  const shown = html.match(/<time datetime="(\d{4}-\d{2}-\d{2})/i);
  assert.ok(modified, 'dateModified missing');
  assert.ok(shown, 'visible time missing');
  assert.equal(modified[1], shown[1]);
  assert.equal(html.includes('"datePublished"'), false);

  const category = fs.readFileSync(categoryPath, 'utf8');
  assert.match(category, /"@type":"TechArticle"/);
  assert.match(category, /"isPartOf":\{"@id":"https:\/\/escape\.tech\/#website"\}/);
});
