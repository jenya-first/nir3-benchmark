import { BENCH_DATASET_VERSION } from '$app/env/private';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

// The data is not awaited: SvelteKit sends the page with the pending state and streams the
// resolved promise in the same response.
export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'x-render-mode': 'ssr-stream' });
  return {
    initialData: serverApi.getShowcase('motor-oils', {
      page: 1,
      pageSize: 24,
      sort: 'price-asc',
      quality: [],
      viscosity: [],
      brand: [],
    }),
    datasetVersion: BENCH_DATASET_VERSION,
  };
};
