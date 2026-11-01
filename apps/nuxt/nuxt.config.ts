import { fileURLToPath } from 'node:url';
import { getBuildFixtureData } from '@nir3/fixtures';

const datasetVersion = process.env.BENCH_DATASET_VERSION ?? '1.0.1';
const sharedAssets = (directory: string) =>
  fileURLToPath(new URL(`../../assets/${directory}`, import.meta.url));

export default defineNuxtConfig({
  compatibilityDate: '2026-10-27',
  // The benchmark makes no external requests and measures production builds only.
  telemetry: false,
  devtools: { enabled: false },
  components: [{ path: '~/components', pathPrefix: false }],
  // Same strictness as the shared TypeScript configuration of the other applications.
  typescript: {
    tsConfig: {
      compilerOptions: { noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true },
    },
  },
  css: ['@nir3/styles/reset.css', '@nir3/styles/tokens.css', '@nir3/styles/layout.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      meta: [{ name: 'viewport', content: 'width=device-width' }],
      title: 'NIR3 Benchmark',
    },
  },
  // Shared images belong to the asset service: template URLs stay as written, not bundled.
  vite: { vue: { template: { transformAssetUrls: false } } },
  runtimeConfig: {
    // Overridden at runtime by NUXT_API_INTERNAL_ORIGIN and NUXT_API_TIMEOUT_MS.
    apiInternalOrigin: 'http://127.0.0.1:4100',
    apiTimeoutMs: 3000,
    public: {
      apiOrigin: '/api',
      datasetVersion,
    },
  },
  routeRules: {
    '/': { prerender: true },
    '/catalogs': { prerender: true },
    '/catalogs/**': { prerender: true },
    '/benchmark/rendering/ssg': { prerender: true },
    '/benchmark/rendering/csr': { prerender: true },
    '/benchmark/rendering/ssr': { headers: { 'X-Render-Mode': 'ssr' } },
  },
  nitro: {
    preset: 'node-server',
    // Same delivery as the other stacks: the reverse proxy serves uncompressed responses.
    compressPublicAssets: false,
    prerender: {
      // Prerender exactly the routes that opt in, without crawling links and shared images.
      crawlLinks: false,
      routes: getBuildFixtureData(datasetVersion).catalogs.map(({ slug }) => `/catalogs/${slug}`),
    },
  },
  experimental: {
    defaults: { nuxtLink: { prefetch: false } },
    // Prerendered pages inline their payload; `_payload.json` serves only client navigation.
    payloadExtraction: 'client',
    // No build manifest request on the first client navigation and no background build checks.
    appManifest: false,
  },
  hooks: {
    // Lazy chunks load when they are needed, not ahead of time through `rel="prefetch"` hints.
    'build:manifest': (manifest) => {
      for (const chunk of Object.values(manifest)) chunk.prefetch = false;
    },
  },
  $development: {
    nitro: {
      // Development replacement for the asset service and the reverse proxy.
      publicAssets: [
        { baseURL: '/assets', dir: sharedAssets('generated') },
        { baseURL: '/design', dir: sharedAssets('design') },
      ],
      devProxy: { '/api': { target: 'http://127.0.0.1:4100', changeOrigin: true } },
    },
  },
});
