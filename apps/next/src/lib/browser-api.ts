import { createApiClient } from '@nir3/benchmark-shared/api/client';

export function createBrowserApiClient(expectedDatasetVersion: string, signal?: AbortSignal) {
  return createApiClient({
    origin: new URL(process.env.NEXT_PUBLIC_API_ORIGIN ?? '/api', window.location.origin).href,
    expectedDatasetVersion,
    timeoutMs: 3000,
    ...(signal ? { signal } : {}),
  });
}
