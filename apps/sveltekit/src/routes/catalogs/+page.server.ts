import { BENCH_DATASET_VERSION } from '$app/env/private';
import { getBuildFixtureData } from '@nir3/fixtures';
import type { PageServerLoad } from './$types';

export const prerender = true;

// Build-time fixtures; the prerendered page carries only the catalog list it renders.
export const load: PageServerLoad = () => ({
  catalogs: [...getBuildFixtureData(BENCH_DATASET_VERSION).catalogs]
    .sort((left, right) => left.id - right.id)
    .map(({ id, slug, name, description, image }) => ({ id, slug, name, description, image })),
});
