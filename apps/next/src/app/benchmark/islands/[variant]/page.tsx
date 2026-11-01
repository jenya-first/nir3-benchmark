import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import { findIslandVariant, islandShowcaseQuery } from '@nir3/benchmark-shared/islands';
import { formatRubles } from '@nir3/benchmark-shared/money';
import IslandAction from '../../../../components/islands/IslandAction';
import { islandsServerApi } from '../../../../lib/server-api';
import '@nir3/styles/showcase.css';
import '@nir3/styles/islands.css';

type Props = { params: Promise<{ variant: string }> };

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const variant = findIslandVariant((await params).variant);
  return variant
    ? {
        title: `Интерактивные зоны: ${variant.count} — NIR3 Benchmark`,
        description: 'Серия интерактивных зон с управляемой нагрузкой',
      }
    : {};
}

// Plain links keep the number of Client Components equal to the number of interactive zones.
export default async function Islands({ params }: Props) {
  const variant = findIslandVariant((await params).variant);
  if (!variant) notFound();
  const data = await islandsServerApi.getShowcase('motor-oils', islandShowcaseQuery(variant));
  return (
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
        {data.products.items.map((product, index) => (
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
              <p className="product-card__price">от {formatRubles(product.minPrice.amountMinor)}</p>
              <IslandAction productId={product.id} workUnits={variant.workUnits} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
