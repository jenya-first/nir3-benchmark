import { Link } from 'react-router';
import type { ProductCard as ProductCardData } from '@nir3/benchmark-shared/api/types';
import { formatRubles } from '@nir3/benchmark-shared/money';
const badgeLabels = { standard: 'Стандарт', improved: 'Улучшенное', premium: 'Премиум' } as const;
export default function ProductCard({
  product,
  timing,
}: {
  product: ProductCardData;
  timing?: string | undefined;
}) {
  return (
    <article className="product-card" data-product-id={product.id} data-testid="product-card">
      <Link
        className="product-card__image-link"
        to={`/products/${product.slug}`}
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
          elementtiming={timing}
        />
      </Link>
      <div className="product-card__content">
        {product.badge && (
          <span className={`product-card__badge product-card__badge--${product.badge}`}>
            {badgeLabels[product.badge]}
          </span>
        )}
        <h2 className="product-card__title">
          <Link to={`/products/${product.slug}`}>{product.title}</Link>
        </h2>
        <p className="product-card__description">{product.shortDescription}</p>
        <p className="product-card__price">от {formatRubles(product.minPrice.amountMinor)}</p>
        <Link className="product-card__action" to={`/products/${product.slug}`}>
          Выбрать
        </Link>
      </div>
    </article>
  );
}
