import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import {
  findIslandVariant,
  islandApiDelayMs,
  islandShowcaseQuery,
} from '@nir3/benchmark-shared/islands';
import { formatRubles } from '@nir3/benchmark-shared/money';
import IslandAction from '../components/IslandAction';
import Layout from '../components/Layout';
import { useApiData } from '../lib/useApiData';
import { NotFound } from './Status';

export default function Islands({ slug }: { slug: string }) {
  const variant = findIslandVariant(slug);
  const state = useApiData(
    slug,
    (client) => client.getShowcase('motor-oils', islandShowcaseQuery(variant!)),
    variant ? undefined : 'unknown variant',
    islandApiDelayMs,
  );
  if (!variant) return <NotFound />;
  return (
    <Layout
      title={`Интерактивные зоны: ${variant.count} — NIR3 Benchmark`}
      description="Серия интерактивных зон с управляемой нагрузкой"
      pageId="islands"
    >
      {state.kind === 'loading' && (
        <section
          className="status-page"
          data-testid="islands-loading"
          role="status"
          aria-busy="true"
        >
          <p>Загрузка данных…</p>
        </section>
      )}
      {state.kind === 'error' && (
        <section className="status-page" data-testid="islands-error">
          <h1>Витрина временно недоступна</h1>
          <p>Не удалось получить данные от benchmark API.</p>
        </section>
      )}
      {state.kind === 'ready' && (
        <div
          className="islands-page"
          data-testid="islands-page"
          data-island-count={variant.count}
          data-island-load={variant.load}
        >
          <header className="islands-page__header">
            <div>
              <h1 elementtiming={elementTiming.title}>Интерактивные зоны: {variant.count}</h1>
              <p>
                Нагрузка на зону: {variant.load}, {variant.workUnits} единиц работы
              </p>
            </div>
          </header>
          <div className="product-grid">
            {state.data.products.items.map((product, index) => (
              <article
                key={product.id}
                className="product-card"
                data-product-id={product.id}
                data-testid="island-card"
              >
                <a
                  className="product-card__image-link"
                  href={`/products/${product.slug}`}
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <img
                    src={product.image.src}
                    alt=""
                    width={product.image.width}
                    height={product.image.height}
                    loading="lazy"
                    decoding="async"
                    elementtiming={index === 0 ? elementTiming.media : undefined}
                  />
                </a>
                <div className="product-card__content">
                  <h2 className="product-card__title">
                    <a href={`/products/${product.slug}`}>{product.title}</a>
                  </h2>
                  <p className="product-card__price">
                    от {formatRubles(product.minPrice.amountMinor)}
                  </p>
                  <IslandAction productId={product.id} workUnits={variant.workUnits} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
