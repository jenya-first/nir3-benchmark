<script lang="ts">
  import { page } from '$app/state';
  import { serializeCanonicalShowcaseQuery } from '@nir3/benchmark-shared/api/query';
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import Pagination from '#lib/components/showcase/Pagination.svelte';
  import ProductCard from '#lib/components/showcase/ProductCard.svelte';
  import ShowcaseFilters from '#lib/components/showcase/ShowcaseFilters.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/showcase.css';

  let { data }: PageProps = $props();
  const { query, showcase } = $derived(data);
  const hrefForPage = (page: number) => serializeCanonicalShowcaseQuery({ ...query, page });
</script>

<svelte:head>
  <title>{showcase.showcase.name} — NIR3 Benchmark</title>
  <meta name="description" content={showcase.showcase.description} />
  <link
    rel="canonical"
    href={`/showcases/${page.params.slug}${serializeCanonicalShowcaseQuery(query)}`}
  />
</svelte:head>

<div class="showcase-page">
  <nav class="showcase-page__breadcrumb" aria-label="Хлебные крошки">
    <a href="/">Главная</a>
    <span aria-hidden="true">/</span>
    <a href="/catalogs">Каталоги</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">{showcase.showcase.name}</span>
  </nav>
  <header class="showcase-page__header">
    <div>
      <h1 elementtiming={elementTiming.title}>{showcase.showcase.name}</h1>
      <p>{showcase.showcase.description}</p>
    </div>
    <p class="showcase-page__count" data-testid="product-count">
      <strong>{showcase.products.total}</strong> товаров
    </p>
  </header>
  <div class="showcase-page__layout">
    <aside class="showcase-page__filters" aria-label="Фильтры товаров">
      <details open>
        <summary>Фильтры</summary>
        <ShowcaseFilters filters={showcase.filters} applied={showcase.appliedFilters} {query} />
      </details>
    </aside>
    <section class="showcase-page__results" aria-label="Товары">
      {#if showcase.products.items.length > 0}
        <div class="product-grid" data-testid="product-grid">
          {#each showcase.products.items as product, index (product.id)}
            <ProductCard {product} timing={index === 0 ? elementTiming.media : undefined} />
          {/each}
        </div>
      {:else}
        <div class="showcase-empty" data-testid="showcase-empty">
          <h2>Товары не найдены</h2>
          <p>Измените или сбросьте фильтры, чтобы увидеть товары.</p>
          <a href="?page=1&sort=price-asc">Сбросить фильтры</a>
        </div>
      {/if}
      <Pagination
        page={showcase.products.page}
        pageCount={showcase.products.pageCount}
        {hrefForPage}
      />
    </section>
  </div>
</div>
