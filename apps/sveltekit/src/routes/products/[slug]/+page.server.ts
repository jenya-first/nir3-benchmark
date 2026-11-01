import { error } from '@sveltejs/kit';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
  try {
    const [product, recommendations] = await Promise.all([
      serverApi.getProduct(params.slug),
      serverApi.getRecommendations(params.slug),
    ]);
    return { product, recommendations };
  } catch (cause) {
    if (cause instanceof BenchmarkApiError && cause.status === 404)
      error(404, {
        title: 'Товар не найден',
        message: 'Запрошенный товар отсутствует в наборе данных.',
      });
    error(502, {
      title: 'Товар временно недоступен',
      message: 'Не удалось получить данные от benchmark API.',
    });
  }
};
