import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ProductCard, ShowcasePageResponse } from '../../lib/api/types.js';
import { formatRubles } from '../../lib/formatting/money.js';

interface ShowcaseModeAppProps {
  initialData: ShowcasePageResponse | null;
  endpoint: string;
  mode: 'ssg' | 'ssr' | 'csr';
}
type FilterKey = 'quality' | 'viscosity' | 'brand';

export default function ShowcaseModeApp({ initialData, endpoint, mode }: ShowcaseModeAppProps) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(initialData === null);
  const initialRequestStarted = useRef(false);
  const controller = useRef<AbortController | null>(null);

  const load = async (query: URLSearchParams, updateUrl: boolean) => {
    controller.current?.abort();
    controller.current = new AbortController();
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`${endpoint}?${query}`, {
        headers: { accept: 'application/json' },
        credentials: 'omit',
        signal: controller.current.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setData((await response.json()) as ShowcasePageResponse);
      if (updateUrl) history.pushState(null, '', `${location.pathname}?${query}`);
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialData !== null || initialRequestStarted.current) return;
    initialRequestStarted.current = true;
    const query = new URLSearchParams(location.search);
    if (!query.has('page')) query.set('page', '1');
    if (!query.has('sort')) query.set('sort', 'price-asc');
    void load(query, false);
    return () => controller.current?.abort();
  }, [initialData]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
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
    <div className="mode-showcase" data-render-mode={mode} data-testid="mode-app">
      <header className="mode-showcase__header">
        <div>
          <h1>{data.showcase.name}</h1>
          <p>{data.showcase.description}</p>
        </div>
        <p>
          <strong>{data.products.total}</strong> товаров
        </p>
      </header>
      <div className="mode-showcase__layout">
        <form className="mode-filters" onSubmit={submit}>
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
            {data.products.items.map((product) => (
              <ModeProductCard key={product.id} product={product} />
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

function ModeProductCard({ product }: { product: ProductCard }) {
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
