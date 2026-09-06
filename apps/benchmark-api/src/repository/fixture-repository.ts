import type { components } from '@nir3/contracts';
import { fixtureData } from '@nir3/fixtures';

export type CatalogSummary = components['schemas']['CatalogSummary'];
export type CatalogDetail = components['schemas']['CatalogDetail'];
export type ShowcaseSummary = components['schemas']['ShowcaseSummary'];
export type ProductCard = components['schemas']['ProductCard'];
export type ProductDetail = components['schemas']['ProductDetail'];
export type ShowcasePageResponse = components['schemas']['ShowcasePageResponse'];
export type Sort = components['schemas']['Sort'];
interface ProductFixture {
  showcaseSlug: string;
  card: ProductCard;
  detail: ProductDetail;
}
export interface GetShowcaseInput {
  slug: string;
  page: number;
  pageSize: number;
  sort: Sort;
  quality: string[];
  viscosity: string[];
  brand: string[];
  priceMin?: number;
  priceMax?: number;
}

const clone = <T>(value: T): T => structuredClone(value);
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const nested of Object.values(value)) deepFreeze(nested);
  }
  return value;
}
const compareText = (left: string, right: string) => (left < right ? -1 : left > right ? 1 : 0);

export class FixtureRepository {
  readonly manifest = deepFreeze(clone(fixtureData.manifest));
  readonly #catalogs = deepFreeze(
    clone(fixtureData.catalogs),
  ) as unknown as readonly CatalogDetail[];
  readonly #showcases = deepFreeze(
    clone(fixtureData.showcases),
  ) as unknown as readonly ShowcaseSummary[];
  readonly #products = deepFreeze(
    clone(fixtureData.products),
  ) as unknown as readonly ProductFixture[];
  readonly #recommendations = deepFreeze(clone(fixtureData.recommendations)) as Readonly<
    Record<string, readonly string[]>
  >;
  readonly #catalogBySlug = new Map(this.#catalogs.map((item) => [item.slug, item]));
  readonly #showcaseBySlug = new Map(this.#showcases.map((item) => [item.slug, item]));
  readonly #productBySlug = new Map(this.#products.map((item) => [item.card.slug, item]));
  readonly #productsByShowcase = new Map(
    this.#showcases.map((showcase) => [
      showcase.slug,
      this.#products.filter((item) => item.showcaseSlug === showcase.slug),
    ]),
  );

  getCatalogs(): CatalogSummary[] {
    return clone(
      this.#catalogs
        .map(({ children: _children, showcases: _showcases, ...summary }) => summary)
        .sort((a, b) => a.id - b.id),
    );
  }
  getCatalogBySlug(slug: string): CatalogDetail | null {
    const value = this.#catalogBySlug.get(slug);
    return value ? clone(value) : null;
  }
  getProductBySlug(slug: string): ProductDetail | null {
    const value = this.#productBySlug.get(slug);
    return value ? clone(value.detail) : null;
  }
  getRecommendations(slug: string, limit: number): ProductCard[] | null {
    if (!this.#productBySlug.has(slug)) return null;
    return clone(
      (this.#recommendations[slug] ?? [])
        .slice(0, limit)
        .map((item) => this.#productBySlug.get(item)?.card)
        .filter((item): item is ProductCard => Boolean(item)),
    );
  }
  getShowcasePage(input: GetShowcaseInput): ShowcasePageResponse | null {
    const showcase = this.#showcaseBySlug.get(input.slug);
    if (!showcase) return null;
    const source = this.#productsByShowcase.get(input.slug) ?? [];
    const matches = (selected: string[], value: string) =>
      selected.length === 0 || selected.includes(value);
    const filtered = source.filter(
      ({ card }) =>
        matches(input.quality, card.filterValues.quality) &&
        matches(input.viscosity, card.filterValues.viscosity) &&
        matches(input.brand, card.filterValues.brand) &&
        (input.priceMin === undefined || card.minPrice.amountMinor >= input.priceMin) &&
        (input.priceMax === undefined || card.minPrice.amountMinor <= input.priceMax),
    );
    const sorted = [...filtered].sort((left, right) => {
      if (input.sort === 'title-asc')
        return compareText(left.card.title, right.card.title) || left.card.id - right.card.id;
      const delta = left.card.minPrice.amountMinor - right.card.minPrice.amountMinor;
      return (input.sort === 'price-desc' ? -delta : delta) || left.card.id - right.card.id;
    });
    const total = sorted.length;
    const start = (input.page - 1) * input.pageSize;
    const definitions = (['quality', 'viscosity', 'brand'] as const).map((key) => {
      const counts = new Map<string, number>();
      for (const item of source)
        counts.set(item.card.filterValues[key], (counts.get(item.card.filterValues[key]) ?? 0) + 1);
      return {
        key,
        label: { quality: 'Качество', viscosity: 'Вязкость', brand: 'Бренд' }[key],
        type: 'multi-select' as const,
        options: [...counts]
          .sort(([a], [b]) => compareText(a, b))
          .map(([value, count]) => ({ value, label: value, count })),
      };
    });
    const appliedFilters: ShowcasePageResponse['appliedFilters'] = {
      quality: [...input.quality],
      viscosity: [...input.viscosity],
      brand: [...input.brand],
    };
    if (input.priceMin !== undefined) appliedFilters.priceMin = input.priceMin;
    if (input.priceMax !== undefined) appliedFilters.priceMax = input.priceMax;
    return clone({
      showcase,
      filters: definitions,
      appliedFilters,
      sort: input.sort,
      products: {
        items: sorted.slice(start, start + input.pageSize).map((item) => item.card),
        total,
        page: input.page,
        pageSize: input.pageSize,
        pageCount: Math.ceil(total / input.pageSize),
      },
    });
  }
}
