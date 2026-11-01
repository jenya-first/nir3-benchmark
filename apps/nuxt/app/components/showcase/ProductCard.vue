<script setup lang="ts">
import type { ProductCard } from '@nir3/benchmark-shared/api/types';
import { formatRubles } from '@nir3/benchmark-shared/money';

const { product, timing } = defineProps<{ product: ProductCard; timing?: string | undefined }>();
const badgeLabels = { standard: 'Стандарт', improved: 'Улучшенное', premium: 'Премиум' } as const;
const href = computed(() => `/products/${product.slug}`);
</script>

<template>
  <article class="product-card" :data-product-id="product.id" data-testid="product-card">
    <NuxtLink class="product-card__image-link" :to="href" tabindex="-1" aria-hidden="true">
      <img
        :src="product.image.src"
        alt=""
        :width="product.image.width"
        :height="product.image.height"
        loading="lazy"
        decoding="async"
        :elementtiming="timing"
      />
    </NuxtLink>
    <div class="product-card__content">
      <span
        v-if="product.badge"
        :class="`product-card__badge product-card__badge--${product.badge}`"
      >
        {{ badgeLabels[product.badge] }}
      </span>
      <h2 class="product-card__title">
        <NuxtLink :to="href">{{ product.title }}</NuxtLink>
      </h2>
      <p class="product-card__description">{{ product.shortDescription }}</p>
      <p class="product-card__price">от {{ formatRubles(product.minPrice.amountMinor) }}</p>
      <NuxtLink class="product-card__action" :to="href">Выбрать</NuxtLink>
    </div>
  </article>
</template>
