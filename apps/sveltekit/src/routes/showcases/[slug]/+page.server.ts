import { error } from '@sveltejs/kit';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { parseShowcaseQuery, ShowcaseQueryError } from '@nir3/benchmark-shared/api/query';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
  let query;
  try {
    query = parseShowcaseQuery(url.searchParams);
  } catch (cause) {
    if (cause instanceof ShowcaseQueryError)
      error(400, { title: 'Некорректные параметры витрины', message: cause.message });
    throw cause;
  }
  try {
    return { query, showcase: await serverApi.getShowcase(params.slug, query) };
  } catch (cause) {
    if (cause instanceof BenchmarkApiError && cause.status === 404)
      error(404, {
        title: 'Витрина не найдена',
        message: 'Запрошенная витрина отсутствует в наборе данных.',
      });
    error(502, {
      title: 'Витрина временно недоступна',
      message: 'Не удалось получить данные от benchmark API.',
    });
  }
};
