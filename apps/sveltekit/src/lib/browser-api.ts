import { PUBLIC_API_ORIGIN } from '$app/env/public';
import { createApiClient } from '@nir3/benchmark-shared/api/client';

export function createBrowserApiClient(expectedDatasetVersion: string, signal?: AbortSignal) {
  return createApiClient({
    origin: new URL(PUBLIC_API_ORIGIN, window.location.origin).href,
    expectedDatasetVersion,
    timeoutMs: 3000,
    ...(signal ? { signal } : {}),
  });
}
