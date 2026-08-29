import type { ShowcaseQuery } from './types.js';

export function serializeShowcaseQuery(query: ShowcaseQuery): string {
  const params = new URLSearchParams();
  const scalarEntries = [
    ['page', query.page], ['pageSize', query.pageSize], ['sort', query.sort],
    ['priceMin', query.priceMin], ['priceMax', query.priceMax],
  ] as const;
  for (const [key, value] of scalarEntries) if (value !== undefined) params.set(key, String(value));
  for (const key of ['quality', 'viscosity', 'brand'] as const) {
    for (const value of query[key] ?? []) params.append(key, value);
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}
