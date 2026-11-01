<script lang="ts">
  import type { ProductCard } from '@nir3/benchmark-shared/api/types';
  import { formatRubles } from '@nir3/benchmark-shared/money';

  let { product }: { product: ProductCard } = $props();
</script>

<article class="recommendation-card" data-testid="recommendation-card">
  <a href={`/products/${product.slug}`}
    ><img
      src={product.image.src}
      alt={product.image.alt}
      width={product.image.width}
      height={product.image.height}
      loading="lazy"
      decoding="async"
    />
    <h3>{product.title}</h3>
    <p>{formatRubles(product.minPrice.amountMinor)}</p></a
  >
</article>
