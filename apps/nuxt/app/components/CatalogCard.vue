<script setup lang="ts">
import type { CatalogSummary } from '@nir3/benchmark-shared/api/types';

const {
  href,
  name,
  description,
  image,
  kind = 'catalog',
  timing,
} = defineProps<{
  href: string;
  name: string;
  description: string;
  image: CatalogSummary['image'];
  kind?: 'catalog' | 'showcase';
  timing?: string | undefined;
}>();
</script>

<template>
  <NuxtLink class="catalog-card" :to="href" :data-card-kind="kind">
    <span class="catalog-card__media">
      <img
        :src="image.src"
        :alt="image.alt"
        :width="image.width"
        :height="image.height"
        loading="lazy"
        decoding="async"
        :elementtiming="timing"
      />
    </span>
    <span class="catalog-card__body">
      <span v-if="kind === 'showcase'" class="catalog-card__kind">Витрина</span>
      <span class="catalog-card__title">{{ name }}</span>
      <span class="catalog-card__description">{{ description }}</span>
    </span>
  </NuxtLink>
</template>
