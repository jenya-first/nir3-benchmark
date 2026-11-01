<script setup lang="ts">
import type { ProductCard } from '@nir3/benchmark-shared/api/types';
import { formatRubles } from '@nir3/benchmark-shared/money';

const { product } = defineProps<{ product: ProductCard }>();
</script>

<template>
  <article class="recommendation-card" data-testid="recommendation-card">
    <NuxtLink :to="`/products/${product.slug}`">
      <img
        :src="product.image.src"
        :alt="product.image.alt"
        :width="product.image.width"
        :height="product.image.height"
        loading="lazy"
        decoding="async"
      />
      <h3>{{ product.title }}</h3>
      <p>{{ formatRubles(product.minPrice.amountMinor) }}</p>
    </NuxtLink>
  </article>
</template>
