<script setup lang="ts">
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import '@nir3/styles/product.css';

const route = useRoute();
const slug = String(route.params.slug);

// Product and recommendations are two parallel requests of one navigation.
const { data, error } = await useAsyncData(`product:${slug}`, async () => {
  const api = useBenchmarkApi();
  try {
    const [product, recommendations] = await Promise.all([
      api.getProduct(slug),
      api.getRecommendations(slug),
    ]);
    return { product, recommendations };
  } catch (cause) {
    if (cause instanceof BenchmarkApiError && cause.status === 404)
      throw createError({
        statusCode: 404,
        message: 'Запрошенный товар отсутствует в наборе данных.',
        data: { kind: 'product', title: 'Товар не найден' },
      });
    throw createError({
      statusCode: 502,
      message: 'Не удалось получить данные от benchmark API.',
      data: { kind: 'product', title: 'Товар временно недоступен' },
    });
  }
});
if (error.value) throw createError(error.value);

const attributeValue = (value: string) =>
  value === 'true' ? 'Да' : value === 'false' ? 'Нет' : value;
useHead(() => ({
  title: `${data.value?.product.title} — NIR3 Benchmark`,
  meta: [{ name: 'description', content: data.value?.product.description }],
  link: [{ rel: 'canonical', href: `/products/${slug}` }],
}));
</script>

<template>
  <div v-if="data" class="product-page">
    <nav class="product-page__breadcrumb" aria-label="Хлебные крошки">
      <NuxtLink to="/">Главная</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink to="/catalogs">Каталоги</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink :to="`/showcases/${data.product.showcase.slug}`">
        {{ data.product.showcase.name }}
      </NuxtLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ data.product.title }}</span>
    </nav>
    <div class="product-page__grid">
      <ProductGallery :images="data.product.gallery" />
      <article class="product-page__details">
        <h1 :elementtiming="elementTiming.title">{{ data.product.title }}</h1>
        <section class="product-page__section" aria-labelledby="attributes-heading">
          <h2 id="attributes-heading">Характеристики</h2>
          <dl class="product-attributes">
            <div>
              <dt>Варианты</dt>
              <dd>{{ data.product.variants.map((variant) => variant.label).join(', ') }}</dd>
            </div>
            <div v-for="attribute in data.product.attributes" :key="attribute.label">
              <dt>{{ attribute.label }}</dt>
              <dd>{{ attributeValue(attribute.value) }}</dd>
            </div>
          </dl>
        </section>
        <section class="product-page__section" aria-labelledby="description-heading">
          <h2 id="description-heading">Описание</h2>
          <p class="product-page__description">{{ data.product.description }}</p>
        </section>
      </article>
      <aside class="product-page__aside">
        <ProductPurchase
          :variants="data.product.variants"
          :product-type="data.product.showcase.productType"
        />
      </aside>
    </div>
    <section class="product-recommendations" aria-labelledby="recommendations-heading">
      <h2 id="recommendations-heading">Покупают в комплекте</h2>
      <div class="product-recommendations__grid">
        <RecommendationCard
          v-for="recommendation in data.recommendations"
          :key="recommendation.id"
          :product="recommendation"
        />
      </div>
    </section>
  </div>
</template>
