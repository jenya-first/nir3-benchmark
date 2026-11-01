import { error } from '@sveltejs/kit';
import { BENCH_DATASET_VERSION } from '$app/env/private';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'x-render-mode': 'ssr' });
  try {
    const initialData = await serverApi.getShowcase('motor-oils', {
      page: 1,
      pageSize: 24,
      sort: 'price-asc',
      quality: [],
      viscosity: [],
      brand: [],
    });
    return { initialData, datasetVersion: BENCH_DATASET_VERSION };
  } catch {
    error(502, { message: 'Не удалось получить данные benchmark API.' });
  }
};
