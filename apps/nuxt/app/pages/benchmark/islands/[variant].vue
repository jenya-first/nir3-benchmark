<script setup lang="ts">
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import {
  findIslandVariant,
  islandApiDelayMs,
  islandShowcaseQuery,
} from '@nir3/benchmark-shared/islands';
import { formatRubles } from '@nir3/benchmark-shared/money';
import '@nir3/styles/showcase.css';
import '@nir3/styles/islands.css';

const route = useRoute();
const variant = findIslandVariant(String(route.params.variant), ['eager', 'idle']);
if (!variant) throw createError({ statusCode: 404, message: 'Такой серии нет.' });
const { data: products, error } = await useAsyncData(`islands:${variant.slug}`, async () => {
  const showcase = await useBenchmarkApi({ delayMs: islandApiDelayMs }).getShowcase(
    'motor-oils',
    islandShowcaseQuery(variant),
  );
  return showcase.products.items;
});
if (error.value)
  throw createError({ statusCode: 502, message: 'Не удалось получить данные от benchmark API.' });
useHead({
  title: `Интерактивные зоны: ${variant.count} — NIR3 Benchmark`,
  meta: [{ name: 'description', content: 'Серия интерактивных зон с управляемой нагрузкой' }],
});
</script>

<!-- The whole page hydrates; `idle` variants defer each zone with Nuxt lazy hydration. -->
<template>
  <div
    v-if="variant && products"
    class="islands-page"
    data-testid="islands-page"
    :data-island-count="variant.count"
    :data-island-load="variant.load"
    :data-island-hydration="variant.hydration"
  >
    <header class="islands-page__header">
      <div>
        <h1 :elementtiming="elementTiming.title">Интерактивные зоны: {{ variant.count }}</h1>
        <p>Нагрузка на зону: {{ variant.load }}, {{ variant.workUnits }} единиц работы</p>
      </div>
    </header>
    <div class="product-grid">
      <article
        v-for="(product, index) in products"
        :key="product.id"
        class="product-card"
        :data-product-id="product.id"
        data-testid="island-card"
      >
        <a
          class="product-card__image-link"
          :href="`/products/${product.slug}`"
          tabindex="-1"
          aria-hidden="true"
        >
          <img
            :src="product.image.src"
            alt=""
            :width="product.image.width"
            :height="product.image.height"
            loading="lazy"
            decoding="async"
            :elementtiming="index === 0 ? elementTiming.media : undefined"
          />
        </a>
        <div class="product-card__content">
          <h2 class="product-card__title">
            <a :href="`/products/${product.slug}`">{{ product.title }}</a>
          </h2>
          <p class="product-card__price">от {{ formatRubles(product.minPrice.amountMinor) }}</p>
          <LazyIslandAction
            v-if="variant.hydration === 'idle'"
            hydrate-on-idle
            :product-id="product.id"
            :work-units="variant.workUnits"
          />
          <IslandAction v-else :product-id="product.id" :work-units="variant.workUnits" />
        </div>
      </article>
    </div>
  </div>
</template>
