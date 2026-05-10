import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://erc721.xyz',
  base: '/',
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
    },
  },
  build: {
    format: 'directory',
  },
});
