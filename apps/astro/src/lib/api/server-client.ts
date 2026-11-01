import { API_INTERNAL_ORIGIN, API_TIMEOUT_MS, BENCH_DATASET_VERSION } from 'astro:env/server';
import { createApiClient } from '@nir3/benchmark-shared/api/client';
import { islandApiDelayMs } from '@nir3/benchmark-shared/islands';

// Env integration and server diagnostics stay outside the browser-safe package.
const allowedOrigin = new URL(API_INTERNAL_ORIGIN).origin;
const auditedFetch: typeof fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.origin !== allowedOrigin) throw new Error(`Unexpected server API origin: ${url.origin}`);
  const started = performance.now();
  try {
    const response = await fetch(input, init);
    console.info(
      JSON.stringify({
        event: 'server-api-request',
        url: url.href,
        status: response.status,
        requestId: response.headers.get('x-request-id'),
        durationMs: Number((performance.now() - started).toFixed(2)),
      }),
    );
    return response;
  } catch (error) {
    console.info(JSON.stringify({ event: 'server-api-request', url: url.href, status: 'failed' }));
    throw error;
  }
};

const options = {
  origin: API_INTERNAL_ORIGIN,
  expectedDatasetVersion: BENCH_DATASET_VERSION,
  timeoutMs: API_TIMEOUT_MS,
  fetchImpl: auditedFetch,
};
export const serverApi = createApiClient(options);
// The islands series isolates rendering and hydration from the configured API delay.
export const islandsServerApi = createApiClient({ ...options, delayMs: islandApiDelayMs });
