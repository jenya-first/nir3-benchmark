import { createApiClient } from '@nir3/benchmark-shared/api/client';

export function createBrowserApiClient(
  signal?: AbortSignal,
  expectedDatasetVersion = import.meta.env.VITE_DATASET_VERSION ?? '1.0.1',
  delayMs?: number,
) {
  return createApiClient({
    origin: new URL(import.meta.env.VITE_API_ORIGIN ?? '/api', window.location.origin).href,
    expectedDatasetVersion,
    timeoutMs: 3000,
    ...(signal ? { signal } : {}),
    ...(delayMs === undefined ? {} : { delayMs }),
  });
}
