import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { computeAssetManifest } from './asset-manifest.js';
import { assertFixtureIntegrity } from './integrity.js';

const root = path.resolve(import.meta.dirname, '../../..');
const dataDir = path.join(root, 'packages/fixtures/data');
const load = async <T>(name: string): Promise<T> =>
  JSON.parse(await readFile(path.join(dataDir, name), 'utf8')) as T;
const [catalogs, showcases, products, recommendations, manifest, assets] = await Promise.all([
  load<any[]>('catalogs.json'),
  load<any[]>('showcases.json'),
  load<any[]>('products.json'),
  load<Record<string, string[]>>('recommendations.json'),
  load<any>('manifest.json'),
  readFile(path.join(root, 'assets/manifest.json'), 'utf8').then((value) => JSON.parse(value)),
]);
const errors: string[] = [];
try {
  assertFixtureIntegrity({ catalogs, showcases, products, recommendations, manifest }, '1.0.1');
} catch (error) {
  errors.push(String(error));
}
const assert = (condition: unknown, message: string) => {
  if (!condition) errors.push(message);
};

assert(catalogs.length === 6, 'dataset must contain 6 catalogs');
assert(catalogs[0]?.children?.length >= 3, 'featured catalog must contain 3 child catalogs');
assert(showcases.length === 5, 'dataset must contain 5 showcases');
assert(products.length === 64, 'dataset must contain 64 products');
const measured = products.filter((item) => item.showcaseSlug === manifest.measuredShowcaseSlug);
assert(measured.length === 48, 'measured showcase must contain exactly 48 products');
assert(
  measured.filter((item) => item.detail.variants.length >= 2).length > 24,
  'most measured products need two variants',
);
const measuredProduct = products.find((item) => item.card.slug === manifest.measuredProductSlug);
assert(measuredProduct?.detail.gallery.length === 3, 'measured product needs three gallery images');
assert(
  measuredProduct?.detail.variants[1]?.stock >= 2,
  'measured variant 2 needs stock for quantity 2',
);
for (const product of products) {
  assert(
    product.detail.attributes.length >= 6 && product.detail.attributes.length <= 8,
    `${product.card.slug}: expected 6-8 attributes`,
  );
  assert(
    recommendations[product.card.slug]?.length === 4,
    `${product.card.slug}: expected 4 recommendations`,
  );
}
for (const key of ['quality', 'viscosity', 'brand']) {
  assert(
    new Set(measured.map((item) => item.card.filterValues[key])).size >= 3,
    `${key}: expected at least 3 values`,
  );
}
const stablePayload = JSON.stringify({ catalogs, showcases, products, recommendations });
assert(
  createHash('sha256').update(stablePayload).digest('hex') === manifest.datasetSha256,
  'dataset SHA-256 mismatch',
);
assert(manifest.datasetVersion === '1.0.1', 'unexpected dataset version');
const serialized = stablePayload;
for (const forbidden of [
  'originalId',
  'createdAt',
  'updatedAt',
  'deletedAt',
  'reserved',
  'userId',
  'amazonaws.com',
  's3.timeweb.cloud',
  'http://',
  'https://',
]) {
  assert(!serialized.includes(forbidden), `forbidden value in fixtures: ${forbidden}`);
}
try {
  const actualAssets = await computeAssetManifest(root);
  assert(actualAssets.assetSha256 === assets.assetSha256, 'aggregate asset SHA-256 mismatch');
  assert(
    JSON.stringify(actualAssets.assets) === JSON.stringify(assets.assets),
    'asset manifest mismatch',
  );
} catch (error) {
  errors.push(`asset inventory failed: ${String(error)}`);
}
const referenced = new Set<string>();
JSON.stringify({ catalogs, showcases, products }, (_key, value) => {
  if (typeof value === 'string' && value.startsWith('/assets/')) referenced.add(value);
  return value;
});
const listed = new Set(assets.assets.map((entry: any) => entry.path));
for (const asset of referenced) assert(listed.has(asset), `${asset}: absent from asset manifest`);

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `Fixtures valid: ${products.length} products, ${referenced.size} referenced assets, ${manifest.datasetSha256}`,
  );
}
