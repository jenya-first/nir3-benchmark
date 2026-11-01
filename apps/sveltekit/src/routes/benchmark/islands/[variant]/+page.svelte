<script lang="ts">
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import { formatRubles } from '@nir3/benchmark-shared/money';
  import IslandAction from '#lib/components/islands/IslandAction.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/showcase.css';
  import '@nir3/styles/islands.css';

  let { data }: PageProps = $props();
  const { variant, products } = $derived(data);
</script>

<svelte:head>
  <title>Интерактивные зоны: {variant.count} — NIR3 Benchmark</title>
  <meta name="description" content="Серия интерактивных зон с управляемой нагрузкой" />
</svelte:head>

<!-- The whole page hydrates; each card adds one interactive zone with the controlled work. -->
<div
  class="islands-page"
  data-testid="islands-page"
  data-island-count={variant.count}
  data-island-load={variant.load}
>
  <header class="islands-page__header">
    <div>
      <h1 elementtiming={elementTiming.title}>Интерактивные зоны: {variant.count}</h1>
      <p>
        Нагрузка на зону: {variant.load}, {variant.workUnits} единиц работы
      </p>
    </div>
  </header>
  <div class="product-grid">
    {#each products as product, index (product.id)}
      <article class="product-card" data-product-id={product.id} data-testid="island-card">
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
            elementtiming={index === 0 ? elementTiming.media : undefined}
          />
        </a>
        <div class="product-card__content">
          <h2 class="product-card__title">
            <a href={`/products/${product.slug}`}>{product.title}</a>
          </h2>
          <p class="product-card__price">от {formatRubles(product.minPrice.amountMinor)}</p>
          <IslandAction productId={product.id} workUnits={variant.workUnits} />
        </div>
      </article>
    {/each}
  </div>
</div>
