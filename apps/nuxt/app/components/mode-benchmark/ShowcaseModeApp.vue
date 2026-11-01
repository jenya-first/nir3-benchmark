<script setup lang="ts">
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
} from '@nir3/benchmark-shared/api/query';
import type { ShowcasePageResponse } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import { formatRubles } from '@nir3/benchmark-shared/money';

type FilterKey = 'quality' | 'viscosity' | 'brand';

// Each mode page renders the app once; the initial data is not replaced by the router.
const { initialData, mode } = defineProps<{
  initialData: ShowcasePageResponse | null;
  mode: 'ssg' | 'ssr' | 'csr';
}>();
const router = useRouter();
const data = shallowRef(initialData);
const error = ref(false);
const loading = ref(initialData === null);
const hydrated = ref(false);
let controller: AbortController | null = null;
let activeRequest = 0;

// Only the query changes; the router keeps the history entries without reloading the page.
const setQuery = (search: string, replace: boolean) => {
  const query = Object.fromEntries(
    [...new URLSearchParams(search).keys()].map((key) => [
      key,
      new URLSearchParams(search).getAll(key),
    ]),
  );
  return replace ? router.replace({ query, hash: location.hash }) : router.push({ query });
};

async function load(query: URLSearchParams, updateUrl: boolean) {
  controller?.abort();
  const currentController = new AbortController();
  controller = currentController;
  const requestId = ++activeRequest;
  loading.value = true;
  error.value = false;
  try {
    const result = await useBenchmarkApi({ signal: currentController.signal }).getShowcase(
      'motor-oils',
      parseShowcaseQuery(query),
    );
    if (requestId !== activeRequest) return;
    data.value = result;
    if (updateUrl)
      await setQuery(serializeCanonicalShowcaseQuery(parseShowcaseQuery(query)), false);
  } catch (cause) {
    if (
      requestId === activeRequest &&
      !(cause instanceof BenchmarkApiError && cause.code === 'ABORTED')
    )
      error.value = true;
  } finally {
    if (requestId === activeRequest) {
      loading.value = false;
      controller = null;
    }
  }
}

const onPopState = () => void load(new URLSearchParams(location.search), false);
onMounted(() => {
  hydrated.value = true;
  void setQuery('', true);
  if (initialData === null)
    void load(new URLSearchParams('page=1&pageSize=24&sort=price-asc'), false);
  window.addEventListener('popstate', onPopState);
});
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState);
  activeRequest++;
  controller?.abort();
  controller = null;
});

function submit(event: Event) {
  const query = new URLSearchParams(new FormData(event.currentTarget as HTMLFormElement) as never);
  query.set('page', '1');
  void load(query, true);
}
function goToPage(page: number) {
  const query = new URLSearchParams(location.search);
  query.set('page', String(page));
  if (!query.has('sort')) query.set('sort', data.value?.sort ?? 'price-asc');
  void load(query, true);
}
// Form defaults are present or absent attributes. Vue types describe the boolean property,
// while with `.attr` the value is the attribute text: '' sets it, undefined removes it.
const formDefault = (on: boolean) => (on ? '' : undefined) as boolean | undefined;
const formKey = computed(() =>
  data.value
    ? serializeCanonicalShowcaseQuery({ sort: data.value.sort, ...data.value.appliedFilters })
    : '',
);
</script>

<template>
  <ShowcaseSkeleton v-if="!data && loading" :mode="mode" />
  <section v-else-if="!data || error" class="mode-error" :data-render-mode="mode">
    <h1>Витрина временно недоступна</h1>
    <p>Не удалось получить данные benchmark API.</p>
  </section>
  <div
    v-else
    class="mode-showcase"
    :data-render-mode="mode"
    data-testid="mode-app"
    :data-ready="hydrated && !loading"
  >
    <header class="mode-showcase__header">
      <div>
        <h1 :elementtiming="elementTiming.title">{{ data.showcase.name }}</h1>
        <p>{{ data.showcase.description }}</p>
      </div>
      <p>
        <strong>{{ data.products.total }}</strong> товаров
      </p>
    </header>
    <div class="mode-showcase__layout">
      <!-- Form defaults are attributes, so a recreated form starts from the applied state. -->
      <form :key="formKey" class="mode-filters" @submit.prevent="submit">
        <label>
          Сортировка
          <select name="sort">
            <option value="price-asc" :selected.attr="formDefault(data.sort === 'price-asc')">
              Сначала дешевле
            </option>
            <option value="price-desc" :selected.attr="formDefault(data.sort === 'price-desc')">
              Сначала дороже
            </option>
            <option value="title-asc" :selected.attr="formDefault(data.sort === 'title-asc')">
              По названию
            </option>
          </select>
        </label>
        <fieldset v-for="filter in data.filters" :key="filter.key">
          <legend>{{ filter.label }}</legend>
          <label v-for="option in filter.options" :key="option.value">
            <input
              type="checkbox"
              :name="filter.key"
              :value="option.value"
              :checked.attr="
                formDefault(data.appliedFilters[filter.key as FilterKey].includes(option.value))
              "
            />
            <span>{{ option.label }}</span>
            <small>{{ option.count }}</small>
          </label>
        </fieldset>
        <button type="submit">Применить</button>
      </form>
      <section aria-label="Товары" :aria-busy="loading">
        <div class="mode-product-grid">
          <article
            v-for="(product, index) in data.products.items"
            :key="product.id"
            class="mode-product-card"
            :data-product-id="product.id"
            data-testid="mode-product-card"
          >
            <a :href="`/products/${product.slug}`">
              <img
                :src="product.image.src"
                :alt="product.image.alt"
                :width="product.image.width"
                :height="product.image.height"
                loading="lazy"
                :elementtiming="index === 0 ? elementTiming.media : undefined"
              />
              <h2>{{ product.title }}</h2>
            </a>
            <p>{{ product.shortDescription }}</p>
            <strong>от {{ formatRubles(product.minPrice.amountMinor) }}</strong>
          </article>
        </div>
        <p v-if="data.products.items.length === 0" class="mode-empty">Товары не найдены</p>
        <nav
          v-if="data.products.pageCount > 1"
          class="mode-pagination"
          aria-label="Страницы товаров"
        >
          <button
            v-for="page in data.products.pageCount"
            :key="page"
            type="button"
            :disabled="page === data.products.page"
            :aria-current="page === data.products.page ? 'page' : undefined"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </nav>
      </section>
    </div>
  </div>
</template>
