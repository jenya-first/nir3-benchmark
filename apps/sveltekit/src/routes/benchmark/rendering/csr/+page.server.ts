import { BENCH_DATASET_VERSION } from '$app/env/private';
import type { PageServerLoad } from './$types';

export const prerender = true;

export const load: PageServerLoad = () => ({ datasetVersion: BENCH_DATASET_VERSION });
