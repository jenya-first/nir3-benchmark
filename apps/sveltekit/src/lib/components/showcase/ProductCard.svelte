<script lang="ts">
  import type { ProductCard } from '@nir3/benchmark-shared/api/types';
  import { formatRubles } from '@nir3/benchmark-shared/money';

  let { product, timing }: { product: ProductCard; timing?: string | undefined } = $props();
  const badgeLabels = { standard: 'Стандарт', improved: 'Улучшенное', premium: 'Премиум' } as const;
</script>

<article class="product-card" data-product-id={product.id} data-testid="product-card">
  <a
    class="product-card__image-link"
    href={`/products/${product.slug}`}
    tabindex="-1"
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
  </a>
  <div class="product-card__content">
    {#if product.badge}
      <span class={`product-card__badge product-card__badge--${product.badge}`}>
        {badgeLabels[product.badge]}
      </span>
    {/if}
    <h2 class="product-card__title"><a href={`/products/${product.slug}`}>{product.title}</a></h2>
    <p class="product-card__description">{product.shortDescription}</p>
    <p class="product-card__price">от {formatRubles(product.minPrice.amountMinor)}</p>
    <a class="product-card__action" href={`/products/${product.slug}`}>Выбрать</a>
  </div>
</article>
