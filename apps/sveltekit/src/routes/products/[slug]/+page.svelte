<script lang="ts">
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import ProductGallery from '#lib/components/product/ProductGallery.svelte';
  import ProductPurchase from '#lib/components/product/ProductPurchase.svelte';
  import RecommendationCard from '#lib/components/product/RecommendationCard.svelte';
  import type { PageProps } from './$types';
  import '@nir3/styles/product.css';

  let { data }: PageProps = $props();
  const { product, recommendations } = $derived(data);
  const attributeValue = (value: string) =>
    value === 'true' ? 'Да' : value === 'false' ? 'Нет' : value;
</script>

<svelte:head>
  <title>{product.title} — NIR3 Benchmark</title>
  <meta name="description" content={product.description} />
  <link rel="canonical" href={`/products/${product.slug}`} />
</svelte:head>

<div class="product-page">
  <nav class="product-page__breadcrumb" aria-label="Хлебные крошки">
    <a href="/">Главная</a>
    <span aria-hidden="true">/</span>
    <a href="/catalogs">Каталоги</a>
    <span aria-hidden="true">/</span>
    <a href={`/showcases/${product.showcase.slug}`}>{product.showcase.name}</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">{product.title}</span>
  </nav>
  <!-- The page component is reused across products; interactive state starts over for each one. -->
  {#key product.id}
    <div class="product-page__grid">
      <ProductGallery images={product.gallery} />
      <article class="product-page__details">
        <h1 elementtiming={elementTiming.title}>{product.title}</h1>
        <section class="product-page__section" aria-labelledby="attributes-heading">
          <h2 id="attributes-heading">Характеристики</h2>
          <dl class="product-attributes">
            <div>
              <dt>Варианты</dt>
              <dd>{product.variants.map((variant) => variant.label).join(', ')}</dd>
            </div>
            {#each product.attributes as attribute (attribute.label)}
              <div>
                <dt>{attribute.label}</dt>
                <dd>{attributeValue(attribute.value)}</dd>
              </div>
            {/each}
          </dl>
        </section>
        <section class="product-page__section" aria-labelledby="description-heading">
          <h2 id="description-heading">Описание</h2>
          <p class="product-page__description">{product.description}</p>
        </section>
      </article>
      <aside class="product-page__aside">
        <ProductPurchase variants={product.variants} productType={product.showcase.productType} />
      </aside>
    </div>
  {/key}
  <section class="product-recommendations" aria-labelledby="recommendations-heading">
    <h2 id="recommendations-heading">Покупают в комплекте</h2>
    <div class="product-recommendations__grid">
      {#each recommendations as recommendation (recommendation.id)}
        <RecommendationCard product={recommendation} />
      {/each}
    </div>
  </section>
</div>
