import { createApiClient } from '@nir3/benchmark-shared/api/client';

// Env integration and server diagnostics stay outside the browser-safe package.
function auditedFetch(apiOrigin: string): typeof fetch {
  const allowedOrigin = new URL(apiOrigin).origin;
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin !== allowedOrigin)
      throw new Error(`Unexpected server API origin: ${url.origin}`);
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
      console.info(
        JSON.stringify({ event: 'server-api-request', url: url.href, status: 'failed' }),
      );
      throw error;
    }
  };
}

// Data loading is universal: the server fetches the initial page, the browser fetches during
// client navigation. Both use the shared API client with their own origin.
export function useBenchmarkApi(options: { delayMs?: number; signal?: AbortSignal } = {}) {
  const config = useRuntimeConfig();
  if (import.meta.server)
    return createApiClient({
      origin: config.apiInternalOrigin,
      expectedDatasetVersion: config.public.datasetVersion,
      timeoutMs: Number(config.apiTimeoutMs),
      fetchImpl: auditedFetch(config.apiInternalOrigin),
      ...options,
    });
  return createApiClient({
    origin: new URL(config.public.apiOrigin, window.location.origin).href,
    expectedDatasetVersion: config.public.datasetVersion,
    timeoutMs: 3000,
    ...options,
  });
}
