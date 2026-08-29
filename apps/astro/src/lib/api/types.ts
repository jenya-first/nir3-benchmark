import type { components } from '@nir3/contracts';

export type CatalogSummary = components['schemas']['CatalogSummary'];
export type CatalogDetail = components['schemas']['CatalogDetail'];
export type ShowcasePageResponse = components['schemas']['ShowcasePageResponse'];
export type ProductDetail = components['schemas']['ProductDetail'];
export type ProductCard = components['schemas']['ProductCard'];

export interface ShowcaseQuery {
  page?: number;
  pageSize?: number;
  sort?: 'price-asc' | 'price-desc' | 'title-asc';
  quality?: string[];
  viscosity?: string[];
  brand?: string[];
  priceMin?: number;
  priceMax?: number;
}
