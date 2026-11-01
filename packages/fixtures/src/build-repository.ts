import type { components } from '@nir3/contracts';
import { fixtureData } from './data.js';

type ProductCard = components['schemas']['ProductCard'];
type ShowcasePageResponse = components['schemas']['ShowcasePageResponse'];

// Build-time data access for statically generated pages; never imported by browser code.
export function getBuildFixtureData(expectedDatasetVersion: string) {
  if (fixtureData.manifest.datasetVersion !== expectedDatasetVersion) {
    throw new Error(
      `Build dataset version mismatch: expected ${expectedDatasetVersion}, received ${fixtureData.manifest.datasetVersion}.`,
    );
  }
  return fixtureData;
}

export function getBuildShowcasePage(expectedDatasetVersion: string): ShowcasePageResponse {
  const data = getBuildFixtureData(expectedDatasetVersion);
  const showcase = data.showcases.find((item) => item.slug === 'motor-oils') as
    | ShowcasePageResponse['showcase']
    | undefined;
  if (!showcase) throw new Error('Measured showcase motor-oils is missing from build fixtures.');
  const source = data.products
    .filter((item) => item.showcaseSlug === showcase.slug)
    .map((item) => item.card) as ProductCard[];
  const products = [...source].sort(
    (left, right) => left.minPrice.amountMinor - right.minPrice.amountMinor || left.id - right.id,
  );
  const filters = (['quality', 'viscosity', 'brand'] as const).map((key) => {
    const counts = new Map<string, number>();
    for (const product of source)
      counts.set(product.filterValues[key], (counts.get(product.filterValues[key]) ?? 0) + 1);
    return {
      key,
      label: { quality: 'Качество', viscosity: 'Вязкость', brand: 'Бренд' }[key],
      type: 'multi-select' as const,
      options: [...counts]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([value, count]) => ({ value, label: value, count })),
    };
  });
  return structuredClone({
    showcase,
    filters,
    appliedFilters: { quality: [], viscosity: [], brand: [] },
    sort: 'price-asc',
    products: {
      items: products.slice(0, 24),
      total: products.length,
      page: 1,
      pageSize: 24,
      pageCount: Math.ceil(products.length / 24),
    },
  });
}
