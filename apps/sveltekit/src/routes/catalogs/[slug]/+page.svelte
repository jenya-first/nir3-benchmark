<script lang="ts">
  import CatalogCard from '#lib/components/CatalogCard.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/catalogs.css';

  let { data }: PageProps = $props();
  const { name, description, children, showcases } = $derived(data.catalog);
</script>

<svelte:head>
  <title>{name} — NIR3 Benchmark</title>
  <meta name="description" content={description} />
</svelte:head>

<div class="catalog-page">
  <nav class="catalog-page__breadcrumb" aria-label="Хлебные крошки">
    <a href="/">Главная</a><span aria-hidden="true">/</span><a href="/catalogs">Каталоги</a><span
      aria-hidden="true">/</span
    ><span aria-current="page">{name}</span>
  </nav>
  <h1 class="catalog-page__title">{name}</h1>
  <p class="catalog-page__intro">{description}</p>

  {#if children.length > 0}
    <section class="catalog-section" aria-labelledby="child-catalogs-title">
      <h2 id="child-catalogs-title" class="catalog-section__title">Каталоги</h2>
      <ul class="catalog-grid" data-testid="child-catalog-grid">
        {#each children as child (child.id)}
          <li>
            <CatalogCard
              href={`/catalogs/${child.slug}`}
              name={child.name}
              description={child.description}
              image={child.image}
            />
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if showcases.length > 0}
    <section class="catalog-section" aria-labelledby="showcases-title">
      <h2 id="showcases-title" class="catalog-section__title">Витрины</h2>
      <ul class="catalog-grid" data-testid="showcase-grid">
        {#each showcases as showcase (showcase.id)}
          <li>
            <CatalogCard
              href={`/showcases/${showcase.slug}`}
              name={showcase.name}
              description={showcase.description}
              image={showcase.image}
              kind="showcase"
            />
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if children.length === 0 && showcases.length === 0}
    <p class="catalog-page__empty">В этом каталоге пока нет дочерних каталогов или витрин.</p>
  {/if}
</div>
