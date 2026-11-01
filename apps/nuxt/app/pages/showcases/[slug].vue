<script setup lang="ts">
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
  ShowcaseQueryError,
} from '@nir3/benchmark-shared/api/query';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import '@nir3/styles/showcase.css';

const route = useRoute();
const slug = computed(() => String(route.params.slug));
const search = computed(() => new URL(route.fullPath, 'http://route').searchParams);

// One API request per navigation; the key follows the URL, so client navigation reloads it.
const { data, error } = await useAsyncData(
  () => `showcase:${route.fullPath}`,
  async () => {
    let query;
    try {
      query = parseShowcaseQuery(search.value);
    } catch (cause) {
      if (cause instanceof ShowcaseQueryError)
        throw createError({
          statusCode: 400,
          message: cause.message,
          data: { kind: 'showcase', title: 'Некорректные параметры витрины' },
        });
      throw cause;
    }
    try {
      return { query, showcase: await useBenchmarkApi().getShowcase(slug.value, query) };
    } catch (cause) {
      if (cause instanceof BenchmarkApiError && cause.status === 404)
        throw createError({
          statusCode: 404,
          message: 'Запрошенная витрина отсутствует в наборе данных.',
          data: { kind: 'showcase', title: 'Витрина не найдена' },
        });
      throw createError({
        statusCode: 502,
        message: 'Не удалось получить данные от benchmark API.',
        data: { kind: 'showcase', title: 'Витрина временно недоступна' },
      });
    }
  },
);
if (error.value) throw createError(error.value);
// Later client navigations of the same page show their errors on the error page as well.
watch(error, (value) => value && showError(value));

const hrefForPage = (page: number) =>
  `/showcases/${slug.value}${serializeCanonicalShowcaseQuery({ ...data.value?.query, page })}`;
useHead(() => ({
  title: `${data.value?.showcase.showcase.name} — NIR3 Benchmark`,
  meta: [{ name: 'description', content: data.value?.showcase.showcase.description }],
  link: [
    {
      rel: 'canonical',
      href: `/showcases/${slug.value}${serializeCanonicalShowcaseQuery(data.value?.query ?? {})}`,
    },
  ],
}));
</script>

<template>
  <div v-if="data" class="showcase-page">
    <nav class="showcase-page__breadcrumb" aria-label="Хлебные крошки">
      <NuxtLink to="/">Главная</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink to="/catalogs">Каталоги</NuxtLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ data.showcase.showcase.name }}</span>
    </nav>
    <header class="showcase-page__header">
      <div>
        <h1 :elementtiming="elementTiming.title">{{ data.showcase.showcase.name }}</h1>
        <p>{{ data.showcase.showcase.description }}</p>
      </div>
      <p class="showcase-page__count" data-testid="product-count">
        <strong>{{ data.showcase.products.total }}</strong> товаров
      </p>
    </header>
    <div class="showcase-page__layout">
      <aside class="showcase-page__filters" aria-label="Фильтры товаров">
        <details open>
          <summary>Фильтры</summary>
          <ShowcaseFilters
            :key="serializeCanonicalShowcaseQuery(data.query)"
            :filters="data.showcase.filters"
            :applied="data.showcase.appliedFilters"
            :query="data.query"
          />
        </details>
      </aside>
      <section class="showcase-page__results" aria-label="Товары">
        <div
          v-if="data.showcase.products.items.length > 0"
          class="product-grid"
          data-testid="product-grid"
        >
          <ProductCard
            v-for="(product, index) in data.showcase.products.items"
            :key="product.id"
            :product="product"
            :timing="index === 0 ? elementTiming.media : undefined"
          />
        </div>
        <div v-else class="showcase-empty" data-testid="showcase-empty">
          <h2>Товары не найдены</h2>
          <p>Измените или сбросьте фильтры, чтобы увидеть товары.</p>
          <a href="?page=1&sort=price-asc">Сбросить фильтры</a>
        </div>
        <Pagination
          :page="data.showcase.products.page"
          :page-count="data.showcase.products.pageCount"
          :href-for-page="hrefForPage"
        />
      </section>
    </div>
  </div>
</template>
