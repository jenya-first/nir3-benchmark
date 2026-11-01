<script lang="ts">
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import CatalogCard from '#lib/components/CatalogCard.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/catalogs.css';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Каталоги — NIR3 Benchmark</title>
  <meta
    name="description"
    content="Каталоги автомобильных масел, запчастей и сопутствующих товаров"
  />
</svelte:head>

<div class="catalog-page">
  <nav class="catalog-page__breadcrumb" aria-label="Хлебные крошки">
    <a href="/">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Каталоги</span
    >
  </nav>
  <h1 class="catalog-page__title" elementtiming={elementTiming.title}>Каталоги</h1>
  <ul class="catalog-grid" data-testid="catalog-grid">
    {#each data.catalogs as catalog, index (catalog.id)}
      <li>
        <CatalogCard
          href={`/catalogs/${catalog.slug}`}
          name={catalog.name}
          description={catalog.description}
          image={catalog.image}
          timing={index === 0 ? elementTiming.media : undefined}
        />
      </li>
    {/each}
  </ul>
</div>
