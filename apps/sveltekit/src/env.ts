import { defineEnvVars } from '@sveltejs/kit/env';

const withDefault = (fallback: string) => (value: string | undefined) => value || fallback;

export const variables = defineEnvVars({
  API_INTERNAL_ORIGIN: {
    description: 'Benchmark API origin for server-side requests',
    schema: withDefault('http://127.0.0.1:4100'),
  },
  API_TIMEOUT_MS: {
    description: 'Server-side benchmark API timeout',
    schema: (value) => Number(value || 3000),
  },
  BENCH_DATASET_VERSION: {
    description: 'Expected dataset version of fixtures and API responses',
    schema: withDefault('1.0.1'),
  },
  PUBLIC_API_ORIGIN: {
    description: 'Benchmark API origin for browser requests, relative to the page origin',
    public: true,
    static: true,
    schema: withDefault('/api'),
  },
});
