import { error } from '@sveltejs/kit';
import { findIslandVariant, islandShowcaseQuery } from '@nir3/benchmark-shared/islands';
import { islandsServerApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  const variant = findIslandVariant(params.variant);
  if (!variant) error(404, { message: 'Такой серии нет.' });
  try {
    const data = await islandsServerApi.getShowcase('motor-oils', islandShowcaseQuery(variant));
    return { variant, products: data.products.items };
  } catch {
    error(502, { message: 'Не удалось получить данные от benchmark API.' });
  }
};
