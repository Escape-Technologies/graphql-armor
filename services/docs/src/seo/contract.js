// Search contract for the GraphQL Armor docs (armor-seo).
// The docs generator calls these helpers; the tests pin the same rules.

const ORGANIZATION_ID = 'https://escape.tech/#organization';
const WEBSITE_ID = 'https://escape.tech/#website';
const PUBLIC_ORIGIN = 'https://escape.tech';
// The apex serves this path as the getting-started document. It is an alias,
// so the sitemap lists the document, not the alias.
const DOCS_ROOT = '/graphql-armor/docs/';

/** @param {string} pathname */
function withSlash(pathname) {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

/**
 * One TechArticle for a docs page. `dateModified` is the UTC day of
 * `lastUpdatedAt` (milliseconds), the same instant the page shows.
 * `datePublished` stays out: the page shows no publication date.
 * @param {{ title: string, description?: string, url: string, lastUpdatedAt?: number, locale?: string }} page
 */
function articleNode(page) {
  const url = new URL(page.url, PUBLIC_ORIGIN);
  url.pathname = withSlash(url.pathname);
  url.hash = '';
  url.search = '';
  const href = url.href;
  /** @type {Record<string, unknown>} */
  const node = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${href}#article`,
    headline: page.title,
    url: href,
    mainEntityOfPage: href,
    inLanguage: page.locale || 'en',
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    isPartOf: { '@id': WEBSITE_ID },
  };
  if (typeof page.description === 'string' && page.description.trim()) {
    node.description = page.description.trim();
  }
  if (typeof page.lastUpdatedAt === 'number' && Number.isFinite(page.lastUpdatedAt)) {
    node.dateModified = new Date(page.lastUpdatedAt).toISOString().slice(0, 10);
  }
  return node;
}

/**
 * BreadcrumbList item URLs keep the trailing slash the visible links use.
 * Positions are 1, 2, 3, ... in list order.
 * @param {{ itemListElement?: { item?: string, position?: number }[] }} data
 */
function breadcrumbList(data) {
  const itemListElement = (data.itemListElement ?? []).map((item, index) => {
    const next = { ...item, position: index + 1 };
    if (typeof next.item === 'string') {
      const url = new URL(next.item, PUBLIC_ORIGIN);
      url.pathname = withSlash(url.pathname);
      url.hash = '';
      url.search = '';
      next.item = url.href;
    }
    return next;
  });
  return { ...data, itemListElement };
}

/**
 * Sitemap entries for the docs only. The alias root and every page outside
 * `/graphql-armor/docs/` are dropped. Each loc is an escape.tech URL with a
 * trailing slash and a `YYYY-MM-DD` lastmod (`fallbackDay` when the route
 * has none).
 * @param {{ url: string, lastmod?: string | null }[]} items
 * @param {string} fallbackDay
 */
function docsSitemapItems(items, fallbackDay) {
  /** @type {typeof items} */
  const out = [];
  for (const item of items) {
    let url;
    try {
      url = new URL(item.url);
    } catch {
      continue;
    }
    if (url.origin !== PUBLIC_ORIGIN) continue;
    url.pathname = withSlash(url.pathname);
    url.hash = '';
    url.search = '';
    if (url.pathname === DOCS_ROOT || !url.pathname.startsWith(DOCS_ROOT)) continue;
    const dated = typeof item.lastmod === 'string' && item.lastmod ? item.lastmod.slice(0, 10) : fallbackDay;
    out.push({ ...item, url: url.href, lastmod: dated });
  }
  return out;
}

module.exports = {
  ORGANIZATION_ID,
  WEBSITE_ID,
  PUBLIC_ORIGIN,
  DOCS_ROOT,
  articleNode,
  breadcrumbList,
  docsSitemapItems,
};
