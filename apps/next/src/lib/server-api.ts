import { cache } from 'react';
import { createApiClient } from '@nir3/benchmark-shared/api/client';
import { parseShowcaseQuery } from '@nir3/benchmark-shared/api/query';
import { islandApiDelayMs } from '@nir3/benchmark-shared/islands';
import { datasetVersion } from './env';

// Env integration and server diagnostics stay outside the browser-safe package.
const apiOrigin = process.env.API_INTERNAL_ORIGIN ?? 'http://127.0.0.1:4100';
const allowedOrigin = new URL(apiOrigin).origin;

const auditedFetch: typeof fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.origin !== allowedOrigin) throw new Error(`Unexpected server API origin: ${url.origin}`);
  const started = performance.now();
  try {
    // Request-time data: Next must not keep these responses in its data cache.
    const response = await fetch(input, { ...init, cache: 'no-store' });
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
  origin: apiOrigin,
  expectedDatasetVersion: datasetVersion,
  timeoutMs: Number(process.env.API_TIMEOUT_MS ?? 3000),
  fetchImpl: auditedFetch,
};
export const serverApi = createApiClient(options);
// The islands series isolates rendering and hydration from the configured API delay.
export const islandsServerApi = createApiClient({ ...options, delayMs: islandApiDelayMs });

// Metadata and page share one request per navigation.
export const loadShowcase = cache((slug: string, search: string) =>
  serverApi.getShowcase(slug, parseShowcaseQuery(new URLSearchParams(search))),
);
export const loadProduct = cache((slug: string) =>
  Promise.all([serverApi.getProduct(slug), serverApi.getRecommendations(slug)]),
);
