import { Link } from 'react-router';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
} from '@nir3/benchmark-shared/api/query';
import type { ShowcasePageResponse } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import Layout from '../components/Layout';
import ProductCard from '../components/ProductCard';
import ShowcaseFilters from '../components/ShowcaseFilters';
import Pagination from '../components/Pagination';
import { useApiData } from '../lib/useApiData';
import { ApiLoading, apiError } from '../components/ApiStatus';
export default function Showcase({ slug, search }: { slug: string; search: string }) {
  let query: ReturnType<typeof parseShowcaseQuery> | undefined;
  let parseError: unknown;
  try {
    query = parseShowcaseQuery(new URLSearchParams(search));
  } catch (error) {
    parseError = error;
  }
  const canonicalQuery = query ? serializeCanonicalShowcaseQuery(query) : '';
  const state = useApiData<ShowcasePageResponse>(
    slug + canonicalQuery,
    (client) => client.getShowcase(slug, query),
    parseError,
  );
  if (state.kind === 'loading') return <ApiLoading kind="showcase" />;
  const data = state.kind === 'ready' ? state.data : null;
  const { status, errorTitle, errorMessage } = apiError(
    'showcase',
    state.kind === 'error' ? state.error : null,
  );
  const canonicalUrl = '/showcases/' + slug + canonicalQuery;
  const hrefForPage = (page: number) => serializeCanonicalShowcaseQuery({ ...query, page });
  return (
    <Layout
      title={data ? `${data.showcase.name} — NIR3 Benchmark` : `${errorTitle} — NIR3 Benchmark`}
      description={data?.showcase.description ?? errorMessage}
      pageId="showcase"
      canonicalUrl={canonicalUrl}
    >
      {data && query ? (
        <div className="showcase-page" data-testid="showcase-ready">
          <nav className="showcase-page__breadcrumb" aria-label="Хлебные крошки">
            <>
              <Link to="/">Главная</Link>
              <span aria-hidden="true">/</span>
              <Link to="/catalogs">Каталоги</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{data.showcase.name}</span>
            </>
          </nav>
          <header className="showcase-page__header">
            <div>
              <>
                <h1 elementtiming={elementTiming.title}>{data.showcase.name}</h1>
                <p>{data.showcase.description}</p>
              </>
            </div>
            <p className="showcase-page__count" data-testid="product-count">
              <strong>{data.products.total}</strong> товаров
            </p>
          </header>
          <div className="showcase-page__layout">
            <aside className="showcase-page__filters" aria-label="Фильтры товаров">
              <details open>
                <>
                  <summary>Фильтры</summary>
                  <ShowcaseFilters
                    key={canonicalQuery}
                    filters={data.filters}
                    applied={data.appliedFilters}
                    query={query}
                  />
                </>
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
                  <Link to="?page=1&sort=price-asc">Сбросить фильтры</Link>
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
      ) : (
        <section className="showcase-error" data-testid="showcase-error">
          <>
            <p className="showcase-error__code">Ошибка {status}</p>
            <h1>{errorTitle}</h1>
            <p>{errorMessage}</p>
            <Link to="/catalogs">Вернуться в каталоги</Link>
          </>
        </section>
      )}
    </Layout>
  );
}
