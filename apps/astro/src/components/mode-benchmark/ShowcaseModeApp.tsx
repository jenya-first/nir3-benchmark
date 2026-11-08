import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { createBrowserApiClient } from '../../lib/api/browser-client.js';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
} from '@nir3/benchmark-shared/api/query';
import type { ProductCard, ShowcasePageResponse } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import { formatRubles } from '@nir3/benchmark-shared/money';

interface ShowcaseModeAppProps {
  initialData: ShowcasePageResponse | null;
  expectedDatasetVersion: string;
  mode: 'ssg' | 'ssr' | 'ssr-stream' | 'csr';
}
type FilterKey = 'quality' | 'viscosity' | 'brand';

export default function ShowcaseModeApp({
  initialData,
  expectedDatasetVersion,
  mode,
}: ShowcaseModeAppProps) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(initialData === null);
  const [hydrated, setHydrated] = useState(false);
  const initialRequestStarted = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const activeRequest = useRef(0);

  const load = async (query: URLSearchParams, updateUrl: boolean) => {
    controller.current?.abort();
    const currentController = new AbortController();
    controller.current = currentController;
    const requestId = ++activeRequest.current;
    setLoading(true);
    setError(false);
    try {
      const result = await createBrowserApiClient(
        expectedDatasetVersion,
        currentController.signal,
      ).getShowcase('motor-oils', parseShowcaseQuery(query));
      if (requestId !== activeRequest.current) return;
      setData(result);
      if (updateUrl)
        history.pushState(
          null,
          '',
          `${location.pathname}${serializeCanonicalShowcaseQuery(parseShowcaseQuery(query))}`,
        );
    } catch (cause) {
      if (
        requestId === activeRequest.current &&
        !(cause instanceof BenchmarkApiError && cause.code === 'ABORTED')
      )
        setError(true);
    } finally {
      if (requestId === activeRequest.current) {
        setLoading(false);
        controller.current = null;
      }
    }
  };

  useEffect(() => {
    setHydrated(true);
    history.replaceState(null, '', `${location.pathname}${location.hash}`);
    if (initialData === null && !initialRequestStarted.current) {
      initialRequestStarted.current = true;
      const query = new URLSearchParams('page=1&pageSize=24&sort=price-asc');
      void load(query, false);
    }
    const onPopState = () => void load(new URLSearchParams(location.search), false);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      activeRequest.current++;
      controller.current?.abort();
      controller.current = null;
      initialRequestStarted.current = false;
    };
  }, [initialData]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new URLSearchParams(new FormData(event.currentTarget) as never);
    query.set('page', '1');
    void load(query, true);
  };
  const goToPage = (page: number) => {
    const query = new URLSearchParams(location.search);
    query.set('page', String(page));
    if (!query.has('sort')) query.set('sort', data?.sort ?? 'price-asc');
    void load(query, true);
  };

  if (!data && loading) return <ShowcaseSkeleton mode={mode} />;
  if (!data || error)
    return (
      <section className="mode-error" data-render-mode={mode}>
        <h1>Витрина временно недоступна</h1>
        <p>Не удалось получить данные benchmark API.</p>
      </section>
    );
  return (
    <div
      className="mode-showcase"
      data-render-mode={mode}
      data-testid="mode-app"
      data-ready={hydrated && !loading}
    >
      <header className="mode-showcase__header">
        <div>
          <h1 elementtiming={elementTiming.title}>{data.showcase.name}</h1>
          <p>{data.showcase.description}</p>
        </div>
        <p>
          <strong>{data.products.total}</strong> товаров
        </p>
      </header>
      <div className="mode-showcase__layout">
        <form
          className="mode-filters"
          onSubmit={submit}
          key={serializeCanonicalShowcaseQuery({ sort: data.sort, ...data.appliedFilters })}
        >
          <label>
            Сортировка
            <select name="sort" defaultValue={data.sort}>
              <option value="price-asc">Сначала дешевле</option>
              <option value="price-desc">Сначала дороже</option>
              <option value="title-asc">По названию</option>
            </select>
          </label>
          {data.filters.map((filter) => (
            <fieldset key={filter.key}>
              <legend>{filter.label}</legend>
              {filter.options.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    name={filter.key}
                    value={option.value}
                    defaultChecked={data.appliedFilters[filter.key as FilterKey].includes(
                      option.value,
                    )}
                  />
                  <span>{option.label}</span>
                  <small>{option.count}</small>
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit">Применить</button>
        </form>
        <section aria-label="Товары" aria-busy={loading}>
          <div className="mode-product-grid">
            {data.products.items.map((product, index) => (
              <ModeProductCard
                key={product.id}
                product={product}
                timing={index === 0 ? elementTiming.media : undefined}
              />
            ))}
          </div>
          {data.products.items.length === 0 && <p className="mode-empty">Товары не найдены</p>}
          {data.products.pageCount > 1 && (
            <nav className="mode-pagination" aria-label="Страницы товаров">
              {Array.from({ length: data.products.pageCount }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    type="button"
                    key={page}
                    disabled={page === data.products.page}
                    aria-current={page === data.products.page ? 'page' : undefined}
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                ),
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}

function ModeProductCard({
  product,
  timing,
}: {
  product: ProductCard;
  timing?: string | undefined;
}) {
  return (
    <article
      className="mode-product-card"
      data-product-id={product.id}
      data-testid="mode-product-card"
    >
      <a href={`/products/${product.slug}`}>
        <img
          src={product.image.src}
          alt={product.image.alt}
          width={product.image.width}
          height={product.image.height}
          loading="lazy"
          elementtiming={timing}
        />
        <h2>{product.title}</h2>
      </a>
      <p>{product.shortDescription}</p>
      <strong>от {formatRubles(product.minPrice.amountMinor)}</strong>
    </article>
  );
}

function ShowcaseSkeleton({ mode }: { mode: string }) {
  return (
    <div
      className="mode-skeleton"
      data-render-mode={mode}
      data-testid="mode-skeleton"
      aria-label="Загрузка витрины"
    >
      <div className="mode-skeleton__header" />{' '}
      <div className="mode-skeleton__body">
        <div className="mode-skeleton__filters" />
        <div className="mode-skeleton__grid">
          {Array.from({ length: 24 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
