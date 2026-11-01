import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
  ShowcaseQueryError,
} from '@nir3/benchmark-shared/api/query';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import Pagination from '../../../components/showcase/Pagination';
import ProductCard from '../../../components/showcase/ProductCard';
import ShowcaseFilters from '../../../components/showcase/ShowcaseFilters';
import { loadShowcase } from '../../../lib/server-api';
import '@nir3/styles/showcase.css';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const dynamic = 'force-dynamic';

async function readRequest({ params, searchParams }: Props) {
  const { slug } = await params;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams))
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value])
      search.append(key, item);
  return { slug, search: search.toString() };
}

async function load(props: Props) {
  const { slug, search } = await readRequest(props);
  try {
    return { slug, search, data: await loadShowcase(slug, search) };
  } catch (error) {
    if (error instanceof BenchmarkApiError && error.status === 404) notFound();
    if (error instanceof ShowcaseQueryError)
      return {
        slug,
        search,
        error: { title: 'Некорректные параметры витрины', message: error.message },
      };
    throw error;
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const result = await load(props);
  if (!('data' in result) || !result.data)
    return { title: `${result.error?.title} — NIR3 Benchmark`, description: result.error?.message };
  const query = parseShowcaseQuery(new URLSearchParams(result.search));
  return {
    title: `${result.data.showcase.name} — NIR3 Benchmark`,
    description: result.data.showcase.description,
    alternates: {
      canonical: `/showcases/${result.slug}${serializeCanonicalShowcaseQuery(query)}`,
    },
  };
}

export default async function Showcase(props: Props) {
  const result = await load(props);
  if (!('data' in result) || !result.data)
    return (
      <section className="showcase-error" data-testid="showcase-error">
        <p className="showcase-error__code">Ошибка 400</p>
        <h1>{result.error?.title}</h1>
        <p>{result.error?.message}</p>
        <Link href="/catalogs" prefetch={false}>
          Вернуться в каталоги
        </Link>
      </section>
    );
  const { data, slug } = result;
  const query = parseShowcaseQuery(new URLSearchParams(result.search));
  const hrefForPage = (page: number) =>
    `/showcases/${slug}${serializeCanonicalShowcaseQuery({ ...query, page })}`;
  return (
    <div className="showcase-page">
      <nav className="showcase-page__breadcrumb" aria-label="Хлебные крошки">
        <Link href="/" prefetch={false}>
          Главная
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalogs" prefetch={false}>
          Каталоги
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{data.showcase.name}</span>
      </nav>
      <header className="showcase-page__header">
        <div>
          <h1 elementtiming={elementTiming.title}>{data.showcase.name}</h1>
          <p>{data.showcase.description}</p>
        </div>
        <p className="showcase-page__count" data-testid="product-count">
          <strong>{data.products.total}</strong> товаров
        </p>
      </header>
      <div className="showcase-page__layout">
        <aside className="showcase-page__filters" aria-label="Фильтры товаров">
          <details open>
            <summary>Фильтры</summary>
            <ShowcaseFilters
              key={serializeCanonicalShowcaseQuery(query)}
              filters={data.filters}
              applied={data.appliedFilters}
              query={query}
            />
          </details>
        </aside>
        <section className="showcase-page__results" aria-label="Товары">
          {data.products.items.length > 0 ? (
            <div className="product-grid" data-testid="product-grid">
              {data.products.items.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  timing={index === 0 ? elementTiming.media : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="showcase-empty" data-testid="showcase-empty">
              <h2>Товары не найдены</h2>
              <p>Измените или сбросьте фильтры, чтобы увидеть товары.</p>
              <a href="?page=1&sort=price-asc">Сбросить фильтры</a>
            </div>
          )}
          <Pagination
            page={data.products.page}
            pageCount={data.products.pageCount}
            hrefForPage={hrefForPage}
          />
        </section>
      </div>
    </div>
  );
}
