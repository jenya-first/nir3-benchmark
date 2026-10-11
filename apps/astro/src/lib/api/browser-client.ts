import { PUBLIC_API_ORIGIN } from 'astro:env/client';
import { createApiClient } from '@nir3/benchmark-shared/api/client';

export function createBrowserApiClient(expectedDatasetVersion: string, signal?: AbortSignal) {
  return createApiClient({
    origin: PUBLIC_API_ORIGIN,
    expectedDatasetVersion,
    timeoutMs: 3000,
    signal,
  });
}
