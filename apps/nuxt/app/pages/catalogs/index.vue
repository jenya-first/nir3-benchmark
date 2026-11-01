<script setup lang="ts">
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import '@nir3/styles/catalogs.css';

// Prerendered; the page payload carries only the catalog list it renders.
const { data: catalogs } = await useBuildData('catalogs', ({ getBuildFixtureData }, version) =>
  [...getBuildFixtureData(version).catalogs]
    .sort((left, right) => left.id - right.id)
    .map(({ id, slug, name, description, image }) => ({ id, slug, name, description, image })),
);
useHead({
  title: 'Каталоги — NIR3 Benchmark',
  meta: [
    {
      name: 'description',
      content: 'Каталоги автомобильных масел, запчастей и сопутствующих товаров',
    },
  ],
});
</script>

<template>
  <div class="catalog-page">
    <nav class="catalog-page__breadcrumb" aria-label="Хлебные крошки">
      <NuxtLink to="/">Главная</NuxtLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">Каталоги</span>
    </nav>
    <h1 class="catalog-page__title" :elementtiming="elementTiming.title">Каталоги</h1>
    <ul class="catalog-grid" data-testid="catalog-grid">
      <li v-for="(catalog, index) in catalogs" :key="catalog.id">
        <CatalogCard
          :href="`/catalogs/${catalog.slug}`"
          :name="catalog.name"
          :description="catalog.description"
          :image="catalog.image"
          :timing="index === 0 ? elementTiming.media : undefined"
        />
      </li>
    </ul>
  </div>
</template>
