// @ts-check
// Note: type annotations allow type checking and IDEs autocompletion

const lightCodeTheme = require('prism-react-renderer').themes.github;
const darkCodeTheme = require('prism-react-renderer').themes.dracula;
const { docsSitemapItems } = require('./src/seo/contract');
const { buildSha, ensureFullHistory, headCommitDay } = require('./src/seo/git-meta');

// Before the docs plugin reads git. A shallow checkout has no per-file dates.
ensureFullHistory();

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'GraphQL Armor',
  tagline: 'The missing Node GraphQL security security layer',
  url: 'https://escape.tech',
  baseUrl: '/graphql-armor',
  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',
  favicon: 'img/favicon.png',
  trailingSlash: true,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'Escape-Technologies', // Usually your GitHub org/user name.
  projectName: 'graphql-armor', // Usually your repo name.

  // Even if you don't use internalization, you can use this field to set useful
  // metadata like html lang. For example, if your site is Chinese, you may want
  // to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // The commit this deployment was built from. The docs have no other immutable id.
  headTags: [
    {
      tagName: 'meta',
      attributes: {
        name: 'build-sha',
        content: buildSha(),
      },
    },
  ],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      {
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/Escape-Technologies/graphql-armor/blob/main/services/docs/',
          // The line shows the same UTC day TechArticle.dateModified writes.
          showLastUpdateTime: true,
        },
        blog: {
          showReadingTime: true,
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/Escape-Technologies/graphql-armor/blob/main/services/docs/',
        },
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
        sitemap: {
          lastmod: 'date',
          // Served at /graphql-armor/docs/sitemap.xml (baseUrl + this path).
          filename: 'docs/sitemap.xml',
          createSitemapItems: async (params) =>
            docsSitemapItems(await params.defaultCreateSitemapItems(params), headCommitDay()),
        },
      },
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    {
      // Share image: static/img/banner.png, 2560 px wide.
      image: 'img/banner.png',
      navbar: {
        title: 'GraphQL Armor',
        logo: {
          alt: 'GraphQL Armor Logo',
          src: 'img/logo.svg',
          href: 'https://escape.tech/graphql-armor',
          target: '_self',
        },
        items: [
          {
            type: 'doc',
            docId: 'getting-started',
            position: 'left',
            label: 'Getting started',
          },
          {
            href: 'https://github.com/Escape-Technologies/graphql-armor',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'light',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Getting Started',
                to: '/docs/getting-started',
              },
              {
                label: 'Supported Engines',
                to: '/docs/supported-engines',
              },
              {
                label: 'Configuration',
                to: '/docs/category/configuration',
              },
              {
                label: 'Plugins',
                to: '/docs/category/plugins',
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/Escape-Technologies/graphql-armor',
              },
              {
                label: 'Escape Offensive Security Engineering Platform',
                href: 'https://escape.tech',
              },
            ],
          },
        ],
        copyright: `MIT Licensed - Copyright (c) 2022 Escape – GraphQL Security - Built with Docusaurus`,
      },
      prism: {
        theme: lightCodeTheme,
        darkTheme: darkCodeTheme,
      },
    },
};

module.exports = config;
