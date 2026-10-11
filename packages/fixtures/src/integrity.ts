import { createHash } from 'node:crypto';

type RecordValue = Record<string, any>;

export interface FixtureDataset {
  catalogs: RecordValue[];
  showcases: RecordValue[];
  products: RecordValue[];
  recommendations: Record<string, string[]>;
  manifest: RecordValue;
}

export function computeDatasetSha256(
  data: Pick<FixtureDataset, 'catalogs' | 'showcases' | 'products' | 'recommendations'>,
): string {
  // Keep the documented 1.0.0 formula and property order unchanged.
  const payload = JSON.stringify({
    catalogs: data.catalogs,
    showcases: data.showcases,
    products: data.products,
    recommendations: data.recommendations,
  });
  return createHash('sha256').update(payload).digest('hex');
}

export function assertFixtureIntegrity(data: FixtureDataset, expectedVersion: string): void {
  const errors: string[] = [];
  const check = (condition: unknown, message: string) => {
    if (!condition) errors.push(message);
  };
  const { catalogs, showcases, products, recommendations, manifest } = data;
  if (
    !Array.isArray(catalogs) ||
    !Array.isArray(showcases) ||
    !Array.isArray(products) ||
    !recommendations ||
    typeof recommendations !== 'object' ||
    !manifest ||
    typeof manifest !== 'object'
  )
    throw new Error('Fixture integrity failed: invalid top-level structure');

  check(manifest.datasetVersion === expectedVersion, 'dataset version mismatch');
  check(manifest.datasetSha256 === computeDatasetSha256(data), 'dataset SHA-256 mismatch');
  check(
    manifest.catalogCount === catalogs.length && catalogs.length === 6,
    'catalog count mismatch',
  );
  check(
    manifest.showcaseCount === showcases.length && showcases.length === 5,
    'showcase count mismatch',
  );
  check(
    manifest.productCount === products.length && products.length === 64,
    'product count mismatch',
  );

  const unique = (values: unknown[], label: string) =>
    check(
      values.every((value) => typeof value === 'string' && value.length > 0) &&
        new Set(values).size === values.length,
      `${label} must be nonempty and unique`,
    );
  unique(
    catalogs.map((item) => item?.slug),
    'catalog slugs',
  );
  unique(
    showcases.map((item) => item?.slug),
    'showcase slugs',
  );
  unique(
    products.map((item) => item?.card?.slug),
    'product slugs',
  );
  const showcaseSlugs = new Set(showcases.map((item) => item.slug));
  const productSlugs = new Set(products.map((item) => item.card?.slug));
  const measured = products.filter((item) => item?.showcaseSlug === manifest.measuredShowcaseSlug);
  check(
    showcaseSlugs.has(manifest.measuredShowcaseSlug) && measured.length === 48,
    'measured showcase must contain 48 products',
  );
  const measuredProduct = products.find(
    (item) => item?.card?.slug === manifest.measuredProductSlug,
  );
  check(Boolean(measuredProduct), 'measured product is missing');

  const validImage = (image: any) =>
    image &&
    typeof image.src === 'string' &&
    image.src.startsWith('/assets/') &&
    Number.isInteger(image.width) &&
    image.width > 0 &&
    Number.isInteger(image.height) &&
    image.height > 0;
  for (const product of products) {
    const card = product?.card;
    const detail = product?.detail;
    if (!card || !detail || !showcaseSlugs.has(product.showcaseSlug)) {
      errors.push(`invalid product/showcase link: ${card?.slug ?? 'unknown'}`);
      continue;
    }
    check(card.id === detail.id && card.slug === detail.slug, `${card.slug}: card/detail mismatch`);
    check(detail.showcase?.slug === product.showcaseSlug, `${card.slug}: detail showcase mismatch`);
    check(
      typeof card.title === 'string' &&
        card.title.length > 0 &&
        typeof detail.title === 'string' &&
        detail.title.length > 0,
      `${card.slug}: missing title`,
    );
    check(validImage(card.image), `${card.slug}: invalid card image`);
    check(
      Array.isArray(detail.gallery) &&
        detail.gallery.length > 0 &&
        detail.gallery.every(validImage),
      `${card.slug}: invalid gallery`,
    );
    check(
      Array.isArray(detail.variants) &&
        detail.variants.length > 0 &&
        detail.variants.every(
          (variant: any) =>
            typeof variant.id === 'string' &&
            Number.isInteger(variant.stock) &&
            variant.stock >= 0 &&
            validImage(variant.image),
        ),
      `${card.slug}: invalid variants`,
    );
    check(
      card.filterValues &&
        ['quality', 'viscosity', 'brand'].every(
          (key) => typeof card.filterValues[key] === 'string' && card.filterValues[key].length > 0,
        ),
      `${card.slug}: invalid filters`,
    );
    const related = recommendations[card.slug];
    check(
      Array.isArray(related) &&
        related.length === 4 &&
        related.every((slug) => productSlugs.has(slug)),
      `${card.slug}: invalid recommendations`,
    );
  }
  for (const catalog of catalogs) {
    check(validImage(catalog.image), `${catalog.slug}: invalid catalog image`);
    check(
      Array.isArray(catalog.children) &&
        catalog.children.every((child: any) => catalogs.some((item) => item.slug === child.slug)),
      `${catalog.slug}: invalid child catalog`,
    );
    check(
      Array.isArray(catalog.showcases) &&
        catalog.showcases.every((item: any) => showcaseSlugs.has(item.slug)),
      `${catalog.slug}: invalid showcase link`,
    );
  }
  for (const showcase of showcases)
    check(validImage(showcase.image), `${showcase.slug}: invalid showcase image`);
  if (errors.length) throw new Error(`Fixture integrity failed:\n- ${errors.join('\n- ')}`);
}
