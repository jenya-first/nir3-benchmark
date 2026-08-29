import node from '@astrojs/node';
import react from '@astrojs/react';
import { defineConfig, envField } from 'astro/config';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  trailingSlash: 'never',
  prefetch: false,
  env: {
    schema: {
      API_INTERNAL_ORIGIN: envField.string({
        context: 'server',
        access: 'secret',
        default: 'http://127.0.0.1:4100',
      }),
      PUBLIC_API_ORIGIN: envField.string({
        context: 'client',
        access: 'public',
        default: 'http://127.0.0.1:4100',
      }),
      PUBLIC_ASSET_ORIGIN: envField.string({
        context: 'client',
        access: 'public',
        default: 'http://127.0.0.1:4321',
      }),
      BENCH_DATASET_VERSION: envField.string({
        context: 'server',
        access: 'secret',
        default: '1.0.0',
      }),
      API_TIMEOUT_MS: envField.number({
        context: 'server',
        access: 'secret',
        default: 3000,
      }),
    },
  },
});
