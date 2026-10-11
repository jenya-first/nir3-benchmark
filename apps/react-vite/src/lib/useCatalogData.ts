import { useEffect, useState } from 'react';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import type { CatalogDetail, CatalogSummary } from '@nir3/benchmark-shared/api/types';
import { createBrowserApiClient } from './api';

type State =
  | { status: 'loading' }
  | { status: 'ready'; data: CatalogSummary[] | CatalogDetail }
  | { status: 'error'; notFound: boolean };

export function useCatalogData(slug?: string): State {
  const [state, setState] = useState<State>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    const client = createBrowserApiClient(controller.signal);
    setState({ status: 'loading' });
    const request = slug === undefined ? client.getCatalogs() : client.getCatalog(slug);
    void request.then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          notFound: error instanceof BenchmarkApiError && error.status === 404,
        });
      },
    );
    return () => controller.abort();
  }, [slug]);
  return state;
}
