import { requestJson, type ApiRequestOptions } from './request.js';
import { serializeShowcaseQuery } from './query.js';
import type {
  CatalogDetail,
  CatalogSummary,
  ProductCard,
  ProductDetail,
  ShowcasePageResponse,
  ShowcaseQuery,
} from './types.js';

export function createApiClient(options: ApiRequestOptions) {
  return {
    getCatalogs: () => requestJson<CatalogSummary[]>('/v1/catalogs', options),
    getCatalog: (slug: string) =>
      requestJson<CatalogDetail>(`/v1/catalogs/${encodeURIComponent(slug)}`, options),
    getShowcase: (slug: string, query: ShowcaseQuery = {}) =>
      requestJson<ShowcasePageResponse>(
        `/v1/showcases/${encodeURIComponent(slug)}${serializeShowcaseQuery(query)}`,
        options,
      ),
    getProduct: (slug: string) =>
      requestJson<ProductDetail>(`/v1/products/${encodeURIComponent(slug)}`, options),
    getRecommendations: (slug: string, limit = 4) =>
      requestJson<ProductCard[]>(
        `/v1/products/${encodeURIComponent(slug)}/recommendations?limit=${limit}`,
        options,
      ),
  };
}
