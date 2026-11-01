import { BenchmarkApiError } from './errors';

export interface ApiRequestOptions {
  origin: string;
  expectedDatasetVersion: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  /** Overrides the configured API response delay through the `delay` query parameter. */
  delayMs?: number;
}

export async function requestJson<T>(path: string, options: ApiRequestOptions): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) onAbort();
  else options.signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
    options.timeoutMs,
  );
  try {
    if (controller.signal.aborted) throw controller.signal.reason;
    const url = resolveApiUrl(options.origin, path);
    if (options.delayMs !== undefined) url.searchParams.set('delay', String(options.delayMs));
    const response = await (options.fetchImpl ?? fetch)(url, {
      headers: { accept: 'application/json' },
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
    });
    if (controller.signal.aborted) throw controller.signal.reason;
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
    let result: T;
    try {
      result = (await response.json()) as T;
    } catch (cause) {
      if (controller.signal.aborted) throw cause;
      throw new BenchmarkApiError(
        'INVALID_RESPONSE',
        'Benchmark API returned invalid JSON.',
        response.status,
        { cause },
      );
    }
    if (controller.signal.aborted) throw controller.signal.reason;
    return result;
  } catch (cause) {
    if (cause instanceof BenchmarkApiError) throw cause;
    if (options.signal?.aborted)
      throw new BenchmarkApiError('ABORTED', 'Benchmark API request was cancelled.', undefined, {
        cause,
      });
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

export function resolveApiUrl(base: string, path: string): URL {
  const url = new URL(base);
  const normalizedBasePath = url.pathname.replace(/\/+$/, '');
  const relativePath = path.replace(/^\/+/, '');
  url.pathname = `${normalizedBasePath}/${relativePath.split('?')[0]}`;
  url.search = path.includes('?') ? path.slice(path.indexOf('?')) : '';
  return url;
}
