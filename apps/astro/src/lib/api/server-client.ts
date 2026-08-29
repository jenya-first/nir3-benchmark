import { API_INTERNAL_ORIGIN, API_TIMEOUT_MS, BENCH_DATASET_VERSION } from 'astro:env/server';
import { createApiClient } from './client.js';

export const serverApi = createApiClient({
  origin: API_INTERNAL_ORIGIN,
  expectedDatasetVersion: BENCH_DATASET_VERSION,
  timeoutMs: API_TIMEOUT_MS,
});
