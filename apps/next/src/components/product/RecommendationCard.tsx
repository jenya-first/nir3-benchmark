import Link from 'next/link';
import type { ProductCard } from '@nir3/benchmark-shared/api/types';
import { formatRubles } from '@nir3/benchmark-shared/money';

export default function RecommendationCard({ product }: { product: ProductCard }) {
  return (
    <article className="recommendation-card" data-testid="recommendation-card">
      <Link href={`/products/${product.slug}`} prefetch={false}>
        <img
          src={product.image.src}
          alt={product.image.alt}
          width={product.image.width}
          height={product.image.height}
          loading="lazy"
          decoding="async"
        />
        <h3>{product.title}</h3>
        <p>{formatRubles(product.minPrice.amountMinor)}</p>
      </Link>
    </article>
  );
}
