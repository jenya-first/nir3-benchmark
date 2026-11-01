import { error } from '@sveltejs/kit';
import { BENCH_DATASET_VERSION } from '$app/env/private';
import { getBuildFixtureData } from '@nir3/fixtures';
import type { EntryGenerator, PageServerLoad } from './$types';

export const prerender = true;

const catalogs = () => getBuildFixtureData(BENCH_DATASET_VERSION).catalogs;

export const entries: EntryGenerator = () => catalogs().map(({ slug }) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
  const catalog = catalogs().find((item) => item.slug === params.slug);
  if (!catalog) error(404, { message: 'Каталог не найден' });
  return {
    catalog: {
      name: catalog.name,
      description: catalog.description,
      children: [...catalog.children].sort((left, right) => left.id - right.id),
      showcases: [...catalog.showcases].sort((left, right) => left.id - right.id),
    },
  };
};
