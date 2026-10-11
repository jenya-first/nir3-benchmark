import type { ShowcaseQuery } from './types.js';

const SORT_VALUES = ['price-asc', 'price-desc', 'title-asc'] as const;

export class ShowcaseQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ShowcaseQueryError';
  }
}

export function parseShowcaseQuery(
  params: URLSearchParams,
): Required<Pick<ShowcaseQuery, 'page' | 'pageSize' | 'sort' | 'quality' | 'viscosity' | 'brand'>> &
  Pick<ShowcaseQuery, 'priceMin' | 'priceMax'> {
  const page = parseInteger(params, 'page', 1, 1);
  const pageSize = parseInteger(params, 'pageSize', 24, 1, 48);
  const sortValue = params.get('sort') ?? 'price-asc';
  if (!SORT_VALUES.includes(sortValue as (typeof SORT_VALUES)[number]))
    throw new ShowcaseQueryError('Параметр sort имеет недопустимое значение.');

  const priceMin = parseOptionalInteger(params, 'priceMin', 0);
  const priceMax = parseOptionalInteger(params, 'priceMax', 0);
  if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax)
    throw new ShowcaseQueryError('Минимальная цена не может превышать максимальную.');

  return {
    page,
    pageSize,
    sort: sortValue as (typeof SORT_VALUES)[number],
    quality: normalizeValues(params.getAll('quality')),
    viscosity: normalizeValues(params.getAll('viscosity')),
    brand: normalizeValues(params.getAll('brand')),
    ...(priceMin === undefined ? {} : { priceMin }),
    ...(priceMax === undefined ? {} : { priceMax }),
  };
}

export function serializeShowcaseQuery(query: ShowcaseQuery): string {
  const params = new URLSearchParams();
  const scalarEntries = [
    ['page', query.page],
    ['pageSize', query.pageSize],
    ['sort', query.sort],
    ['priceMin', query.priceMin],
    ['priceMax', query.priceMax],
  ] as const;
  for (const [key, value] of scalarEntries) if (value !== undefined) params.set(key, String(value));
  for (const key of ['quality', 'viscosity', 'brand'] as const) {
    for (const value of normalizeValues(query[key] ?? [])) params.append(key, value);
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function serializeCanonicalShowcaseQuery(query: ShowcaseQuery): string {
  return serializeShowcaseQuery({
    page: query.page ?? 1,
    ...(query.pageSize !== undefined && query.pageSize !== 24 ? { pageSize: query.pageSize } : {}),
    sort: query.sort ?? 'price-asc',
    quality: query.quality ?? [],
    viscosity: query.viscosity ?? [],
    brand: query.brand ?? [],
    ...(query.priceMin === undefined ? {} : { priceMin: query.priceMin }),
    ...(query.priceMax === undefined ? {} : { priceMax: query.priceMax }),
  });
}

function parseInteger(
  params: URLSearchParams,
  key: string,
  fallback: number,
  minimum: number,
  maximum = Number.MAX_SAFE_INTEGER,
): number {
  const value = parseOptionalInteger(params, key, minimum, maximum);
  return value ?? fallback;
}

function parseOptionalInteger(
  params: URLSearchParams,
  key: string,
  minimum: number,
  maximum = Number.MAX_SAFE_INTEGER,
): number | undefined {
  const raw = params.get(key);
  if (raw === null || raw === '') return undefined;
  if (!/^\d+$/.test(raw)) throw new ShowcaseQueryError(`Параметр ${key} должен быть целым числом.`);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum)
    throw new ShowcaseQueryError(`Параметр ${key} находится вне допустимого диапазона.`);
  return value;
}

function normalizeValues(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((left, right) =>
    left.localeCompare(right),
  );
}
