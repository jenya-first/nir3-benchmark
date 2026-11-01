import { useEffect, useState } from 'react';
import { createBrowserApiClient } from './api';

type Client = ReturnType<typeof createBrowserApiClient>;
type State<T> =
  | { kind: 'loading' }
  | { kind: 'ready'; data: T }
  | { kind: 'error'; error: unknown };

// The route owns this hook and is keyed by its URL. The callback is captured once
// per URL; rerenders never trigger retries or background requests.
export function useApiData<T>(
  key: string,
  load: (client: Client) => Promise<T>,
  invalid?: unknown,
  delayMs?: number,
) {
  const [state, setState] = useState<State<T>>({ kind: 'loading' });
  useEffect(() => {
    if (invalid) return;
    const controller = new AbortController();
    load(createBrowserApiClient(controller.signal, undefined, delayMs)).then(
      (data) => {
        if (!controller.signal.aborted) setState({ kind: 'ready', data });
      },
      (error) => {
        if (!controller.signal.aborted) setState({ kind: 'error', error });
      },
    );
    return () => controller.abort();
  }, [key]);
  return invalid ? { kind: 'error' as const, error: invalid } : state;
}
