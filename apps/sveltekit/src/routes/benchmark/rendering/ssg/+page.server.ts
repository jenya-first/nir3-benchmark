import { BENCH_DATASET_VERSION } from '$app/env/private';
import { getBuildShowcasePage } from '@nir3/fixtures';
import type { PageServerLoad } from './$types';

export const prerender = true;

export const load: PageServerLoad = () => ({
  initialData: getBuildShowcasePage(BENCH_DATASET_VERSION),
  datasetVersion: BENCH_DATASET_VERSION,
});
