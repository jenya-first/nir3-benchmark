import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const rawDir = path.resolve('assets/original/export-2026-08-29');
const dataDir = path.resolve('packages/fixtures/data');
const assetDir = path.resolve('assets/generated');
const generatedAt = '2026-08-29T00:00:00.000Z';
const qualities = ['standard', 'improved', 'premium'] as const;
const qualityLabels: Record<string, (typeof qualities)[number]> = {
  Стандартное: 'standard',
  Улучшенное: 'improved',
  Премиальное: 'premium',
};

const json = async <T>(file: string): Promise<T> =>
  JSON.parse(await readFile(path.join(rawDir, file), 'utf8')) as T;
const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/ё/g, 'e')
    .replace(/[^a-zа-я0-9]+/giu, '-')
    .replace(/^-|-$/g, '')
    .replace(
      /[а-я]/giu,
      (char) =>
        (
          ({
            а: 'a',
            б: 'b',
            в: 'v',
            г: 'g',
            д: 'd',
            е: 'e',
            ж: 'zh',
            з: 'z',
            и: 'i',
            й: 'y',
            к: 'k',
            л: 'l',
            м: 'm',
            н: 'n',
            о: 'o',
            п: 'p',
            р: 'r',
            с: 's',
            т: 't',
            у: 'u',
            ф: 'f',
            х: 'h',
            ц: 'c',
            ч: 'ch',
            ш: 'sh',
            щ: 'sch',
            ъ: '',
            ы: 'y',
            ь: '',
            э: 'e',
            ю: 'yu',
            я: 'ya',
          }) as Record<string, string>
        )[char] ?? char,
    );
const money = (amount: number) => ({
  amountMinor: Math.max(0, Math.round(amount * 100)),
  currency: 'RUB' as const,
});

async function makeImage(
  id: string,
  title: string,
  width: number,
  height = width,
  source?: string,
) {
  const filename = `${id}-${width}x${height}.webp`;
  const target = path.join(assetDir, filename);
  let pipeline: sharp.Sharp;
  if (source) pipeline = sharp(source);
  else {
    const safe = title.replace(/[<>&]/g, '').slice(0, 42);
    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f2f0e8"/><circle cx="50%" cy="42%" r="28%" fill="#26372d"/><text x="50%" y="82%" text-anchor="middle" font-family="Arial" font-size="${Math.max(16, width / 22)}" fill="#26372d">${safe}</text></svg>`;
    pipeline = sharp(Buffer.from(svg));
  }
  await pipeline
    .resize(width, height, { fit: 'contain', background: '#f2f0e8' })
    .webp({ quality: 82 })
    .toFile(target);
  return { id: `${id}-${width}x${height}`, src: `/assets/${filename}`, alt: title, width, height };
}

await rm(assetDir, { recursive: true, force: true });
await Promise.all([mkdir(dataDir, { recursive: true }), mkdir(assetDir, { recursive: true })]);
await Promise.all([
  makeImage('hero', 'Масла и технические жидкости', 1280, 720),
  makeImage('hero', 'Масла и технические жидкости', 1920, 1080),
]);
const legacyCatalogs = await json<any[]>('catalogs.json');
const legacyShowcases = await json<any[]>('showcases.json');
const filenames = await readdir(rawDir);
const details = (
  await Promise.all(
    filenames.filter((name) => /^product-\d+\.json$/.test(name)).map((name) => json<any>(name)),
  )
).filter(Boolean);
const measuredLegacy = legacyShowcases.find((item) => item.slug === 'fasovannye-motornye-masla');
const measuredIds = new Set((measuredLegacy?.products ?? []).map((item: any) => item.id));
const measuredSources = details.filter((item) => measuredIds.has(item.id));
if (measuredSources.length < 12)
  throw new Error(`Only ${measuredSources.length} measured source products were exported`);

const sourceImages = await readdir(path.join(rawDir, 'images'));
const sourceFor = (id: number) => {
  const name = sourceImages.find((file) => file.startsWith(`${id}-`));
  return name ? path.join(rawDir, 'images', name) : undefined;
};
const showcaseDefs = [
  { id: 1, slug: 'motor-oils', name: 'Моторные масла', productType: 'piece' },
  { id: 2, slug: 'transmission-oils', name: 'Трансмиссионные масла', productType: 'piece' },
  { id: 3, slug: 'oil-filters', name: 'Масляные фильтры', productType: 'piece' },
  { id: 4, slug: 'air-filters', name: 'Воздушные фильтры', productType: 'piece' },
  { id: 5, slug: 'service-fluids', name: 'Технические жидкости', productType: 'bulk' },
] as const;
const showcaseImages = await Promise.all(
  showcaseDefs.map((item) => makeImage(`showcase-${item.id}`, item.name, 480, 320)),
);
const showcases = showcaseDefs.map((item, index) => ({
  ...item,
  description: `Фиксированная витрина «${item.name}»`,
  image: showcaseImages[index],
}));

const products: any[] = [];
for (let index = 0; index < 64; index++) {
  const measured = index < 48;
  const source = measured
    ? measuredSources[index % measuredSources.length]
    : details[(index + measuredSources.length) % details.length];
  const id = index + 1;
  const showcase = measured ? showcases[0] : showcases[1 + ((index - 48) % 4)];
  const canonical = index === 0;
  const slug = canonical ? 'synthetic-oil-5w30' : `${slugify(source.title || 'product')}-${id}`;
  const title = canonical
    ? 'Синтетическое моторное масло 5W-30'
    : `${source.title || 'Товар'}${measured && index >= measuredSources.length ? ` — вариант ${Math.floor(index / measuredSources.length) + 1}` : ''}`;
  const attrs = [...(source.specifications?.attributes ?? [])].slice(0, 8);
  while (attrs.length < 6)
    attrs.push({
      name:
        ['Назначение', 'Серия', 'Допуск', 'Состав', 'Сезон', 'Класс'][attrs.length] ?? 'Параметр',
      value:
        ['Легковой транспорт', 'Benchmark', 'API SP', 'Синтетическое', 'Всесезонное', 'Премиум'][
          attrs.length
        ] ?? 'Да',
    });
  const attrValue = (name: string, fallback: string) =>
    String(attrs.find((a: any) => a.name === name)?.value ?? fallback);
  const qualityLabel = attrValue(
    'Качество',
    ['Стандартное', 'Улучшенное', 'Премиальное'][index % 3],
  );
  const variants = source.productVariants?.length
    ? source.productVariants.slice(0, 2)
    : [
        {
          articleNumber: `NIR3-${id}-1`,
          price: 1000 + id * 25,
          quantity: 10,
          modifications: [{ value: '1 л' }],
        },
      ];
  if (variants.length === 1)
    variants.push({
      ...variants[0],
      articleNumber: `${variants[0].articleNumber}-B`,
      price: Number(variants[0].price) * 2,
      modifications: [{ value: '4 л' }],
    });
  const cardImage = await makeImage(`product-${id}`, title, 360, 360, sourceFor(source.id));
  const galleryBase = await makeImage(
    `product-${id}-gallery`,
    title,
    800,
    800,
    sourceFor(source.id),
  );
  const gallery = canonical
    ? [
        galleryBase,
        await makeImage(
          `product-${id}-gallery-2`,
          `${title}, вид 2`,
          800,
          800,
          sourceFor(source.id),
        ),
        await makeImage(
          `product-${id}-gallery-3`,
          `${title}, вид 3`,
          800,
          800,
          sourceFor(source.id),
        ),
      ]
    : [galleryBase];
  const normalizedVariants = variants.map((variant: any, variantIndex: number) => ({
    id: `${id}-${variantIndex + 1}`,
    sku: String(variant.articleNumber ?? `NIR3-${id}-${variantIndex + 1}`),
    label: String(variant.modifications?.[0]?.value ?? `${variantIndex + 1} л`),
    price: money(Number(variant.price ?? 1000 + id * 25)),
    stock: Math.max(0, Number(variant.quantity ?? 10) - Number(variant.reserved ?? 0)),
    image: cardImage,
  }));
  products.push({
    showcaseSlug: showcase.slug,
    card: {
      id,
      slug,
      title,
      shortDescription: String(source.description || `Описание товара «${title}»`).slice(0, 180),
      image: cardImage,
      minPrice: normalizedVariants.reduce(
        (min: any, item: any) => (item.price.amountMinor < min.amountMinor ? item.price : min),
        normalizedVariants[0].price,
      ),
      badge: qualityLabels[qualityLabel] ?? qualities[index % 3],
      filterValues: {
        quality: qualityLabels[qualityLabel] ?? qualities[index % 3],
        viscosity: slugify(attrValue('SAE', ['5w-30', '5w-40', '10w-40'][index % 3])),
        brand: slugify(attrValue('Бренд масла', ['havens', 'mag', 'zic'][index % 3])),
      },
    },
    detail: {
      id,
      slug,
      title,
      description: String(source.description || `Подробное описание товара «${title}».`),
      showcase: {
        id: showcase.id,
        slug: showcase.slug,
        name: showcase.name,
        productType: showcase.productType,
      },
      gallery,
      attributes: attrs.slice(0, 8).map((attr: any) => ({
        key: slugify(attr.name),
        label: String(attr.name),
        value: String(attr.value),
      })),
      variants: normalizedVariants,
    },
  });
}

const catalogImages = await Promise.all(
  legacyCatalogs
    .slice(0, 6)
    .map((item, index) => makeImage(`catalog-${index + 1}`, item.name, 480, 320)),
);
const catalogs = legacyCatalogs.slice(0, 6).map((item, index) => ({
  id: index + 1,
  slug: index === 0 ? 'oils' : slugify(item.name),
  name: item.name,
  description: item.description || `Каталог «${item.name}»`,
  featured: index < 3,
  image: catalogImages[index],
  children: [],
  showcases: index === 0 ? showcases.slice(0, 3) : [showcases[index % showcases.length]],
}));
catalogs[0].children = catalogs
  .slice(1, 4)
  .map(({ children: _children, showcases: _showcases, ...summary }) => summary);
const recommendations = Object.fromEntries(
  products.map((product, index) => [
    product.card.slug,
    [1, 2, 3, 4].map((offset) => products[(index + offset) % 48].card.slug),
  ]),
);

const stablePayload = JSON.stringify({ catalogs, showcases, products, recommendations });
const datasetSha256 = createHash('sha256').update(stablePayload).digest('hex');
const manifest = {
  datasetVersion: '1.0.0',
  datasetSha256,
  seed: 20260822,
  generatedAt,
  catalogCount: 6,
  showcaseCount: 5,
  productCount: 64,
  measuredShowcaseSlug: 'motor-oils',
  measuredProductSlug: 'synthetic-oil-5w30',
};
await Promise.all([
  writeFile(path.join(dataDir, 'catalogs.json'), `${JSON.stringify(catalogs, null, 2)}\n`),
  writeFile(path.join(dataDir, 'showcases.json'), `${JSON.stringify(showcases, null, 2)}\n`),
  writeFile(path.join(dataDir, 'products.json'), `${JSON.stringify(products, null, 2)}\n`),
  writeFile(
    path.join(dataDir, 'recommendations.json'),
    `${JSON.stringify(recommendations, null, 2)}\n`,
  ),
  writeFile(path.join(dataDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`),
]);
const assetFiles = (await readdir(assetDir)).sort();
const assetManifest = {
  assets: await Promise.all(
    assetFiles.map(async (file) => ({
      path: `/assets/${file}`,
      bytes: (await readFile(path.join(assetDir, file))).byteLength,
    })),
  ),
};
await writeFile(
  path.resolve('assets/manifest.json'),
  `${JSON.stringify(assetManifest, null, 2)}\n`,
);
console.log(`Generated dataset ${manifest.datasetVersion}: ${datasetSha256}`);
