import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = (process.env.LEGACY_API_ORIGIN ?? 'https://test-api.maslo-spb.ru').replace(
  /\/$/,
  '',
);
const exportDate = process.env.LEGACY_EXPORT_DATE ?? '2026-08-29';
const outputDir = path.resolve('assets', 'original', `export-${exportDate}`);
const imageDir = path.join(outputDir, 'images');
const failures: Array<{ resource: string; reason: string }> = [];

async function get(url: string): Promise<Response> {
  const parsed = new URL(url, origin);
  if (parsed.origin !== new URL(origin).origin)
    throw new Error(`Blocked non-legacy origin: ${parsed.origin}`);
  const response = await fetch(parsed, { method: 'GET', signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`GET ${parsed.pathname} returned ${response.status}`);
  return response;
}

async function getJson<T>(pathname: string): Promise<T> {
  return (await get(pathname)).json() as Promise<T>;
}

function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      if (key === 'link' && typeof item === 'string') {
        const url = new URL(item);
        return [key, `${url.origin}${url.pathname}`];
      }
      return [key, sanitize(item)];
    }),
  );
}

async function downloadProduct(id: number): Promise<void> {
  try {
    const detail = await getJson<any>(`/v1/products/${id}`);
    for (const variant of detail.productVariants ?? []) {
      for (const file of variant.files ?? []) {
        if (typeof file.link !== 'string') continue;
        try {
          const response = await fetch(file.link, {
            method: 'GET',
            signal: AbortSignal.timeout(30_000),
          });
          if (!response.ok) throw new Error(`image returned ${response.status}`);
          await writeFile(
            path.join(imageDir, `${id}-${file.id}.source`),
            Buffer.from(await response.arrayBuffer()),
          );
        } catch (error) {
          failures.push({ resource: `image:${id}:${file.id}`, reason: String(error) });
        }
      }
    }
    await writeFile(
      path.join(outputDir, `product-${id}.json`),
      `${JSON.stringify(sanitize(detail), null, 2)}\n`,
    );
  } catch (error) {
    failures.push({ resource: `product:${id}`, reason: String(error) });
  }
}

await mkdir(imageDir, { recursive: true });
const [openapi, catalogs, tree, showcases] = await Promise.all([
  getJson('/api-json'),
  getJson<any[]>('/v1/catalogs'),
  getJson('/v1/catalogs/tree'),
  getJson<any[]>('/v1/showcases'),
]);
await Promise.all([
  writeFile(path.join(outputDir, 'legacy-openapi.json'), `${JSON.stringify(openapi, null, 2)}\n`),
  writeFile(
    path.join(outputDir, 'catalogs.json'),
    `${JSON.stringify(sanitize(catalogs), null, 2)}\n`,
  ),
  writeFile(
    path.join(outputDir, 'catalog-tree.json'),
    `${JSON.stringify(sanitize(tree), null, 2)}\n`,
  ),
  writeFile(
    path.join(outputDir, 'showcases.json'),
    `${JSON.stringify(sanitize(showcases), null, 2)}\n`,
  ),
]);

const measured = showcases.find((item) => item.slug === 'fasovannye-motornye-masla');
if (!measured) throw new Error('Measured legacy showcase was not found');
const orderedIds = [
  ...(measured.products ?? []).map((item: any) => item.id),
  ...showcases.flatMap((showcase) => (showcase.products ?? []).map((item: any) => item.id)),
];
const ids = [...new Set<number>(orderedIds)].slice(0, 80);
for (let index = 0; index < ids.length; index += 4) {
  await Promise.all(ids.slice(index, index + 4).map(downloadProduct));
}
await writeFile(path.join(outputDir, 'failures.json'), `${JSON.stringify(failures, null, 2)}\n`);
console.log(
  `Exported ${ids.length - failures.filter((item) => item.resource.startsWith('product:')).length} products; failures: ${failures.length}`,
);
