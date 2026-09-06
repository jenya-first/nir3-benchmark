import { BenchmarkApiError } from './errors.js';

export interface ApiRequestOptions {
  origin: string;
  expectedDatasetVersion: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

export async function requestJson<T>(path: string, options: ApiRequestOptions): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
    options.timeoutMs,
  );
  try {
    const response = await (options.fetchImpl ?? fetch)(
      new URL(path, withTrailingSlash(options.origin)),
      {
        headers: { accept: 'application/json' },
        credentials: 'omit',
        signal: controller.signal,
      },
    );
    if (!response.ok)
      throw new BenchmarkApiError(
        'HTTP_ERROR',
        `Benchmark API returned HTTP ${response.status}.`,
        response.status,
      );
    const actualVersion = response.headers.get('x-dataset-version');
    if (actualVersion !== options.expectedDatasetVersion) {
      throw new BenchmarkApiError(
        'DATASET_VERSION_MISMATCH',
        `Expected dataset ${options.expectedDatasetVersion}, received ${actualVersion ?? 'missing'}.`,
      );
    }
    try {
      return (await response.json()) as T;
    } catch (cause) {
      throw new BenchmarkApiError(
        'INVALID_RESPONSE',
        'Benchmark API returned invalid JSON.',
        response.status,
        { cause },
      );
    }
  } catch (cause) {
    if (cause instanceof BenchmarkApiError) throw cause;
    if (controller.signal.aborted && !options.signal?.aborted)
      throw new BenchmarkApiError(
        'TIMEOUT',
        `Benchmark API request exceeded ${options.timeoutMs} ms.`,
        undefined,
        { cause },
      );
    throw new BenchmarkApiError('NETWORK_ERROR', 'Benchmark API request failed.', undefined, {
      cause,
    });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onAbort);
  }
}

function withTrailingSlash(origin: string): string {
  return origin.endsWith('/') ? origin : `${origin}/`;
}
