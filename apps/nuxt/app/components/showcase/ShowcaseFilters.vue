<script setup lang="ts">
import type { ShowcasePageResponse, ShowcaseQuery } from '@nir3/benchmark-shared/api/types';

const { filters, applied, query } = defineProps<{
  filters: ShowcasePageResponse['filters'];
  applied: ShowcasePageResponse['appliedFilters'];
  query: ShowcaseQuery;
}>();
const sort = computed(() => query.sort ?? 'price-asc');
const selected = (key: string, value: string) =>
  applied[key as 'quality' | 'viscosity' | 'brand'].includes(value);

// A plain GET form works without JavaScript; after hydration a change submits page 1.
function onChange(event: Event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
  if (target instanceof HTMLInputElement && target.type === 'number') return;
  const form = event.currentTarget as HTMLFormElement;
  const page = form.querySelector('[data-page-input]');
  if (page instanceof HTMLInputElement) page.value = '1';
  form.requestSubmit();
}
</script>

<template>
  <form class="showcase-filters" method="get" data-showcase-filters @change="onChange">
    <input type="hidden" name="page" value="1" data-page-input />
    <input
      v-if="query.pageSize !== undefined && query.pageSize !== 24"
      type="hidden"
      name="pageSize"
      :value="query.pageSize"
    />
    <div class="showcase-filters__sort">
      <label for="showcase-sort">Сортировка</label>
      <select id="showcase-sort" name="sort">
        <option value="price-asc" :selected="sort === 'price-asc'">Сначала дешевле</option>
        <option value="price-desc" :selected="sort === 'price-desc'">Сначала дороже</option>
        <option value="title-asc" :selected="sort === 'title-asc'">По названию</option>
      </select>
    </div>
    <fieldset v-for="filter in filters" :key="filter.key" class="showcase-filters__group">
      <legend>{{ filter.label }}</legend>
      <label v-for="option in filter.options" :key="option.value" class="showcase-filters__option">
        <input
          type="checkbox"
          :name="filter.key"
          :value="option.value"
          :checked="selected(filter.key, option.value)"
        />
        <span>{{ option.label }}</span>
        <small>{{ option.count }}</small>
      </label>
    </fieldset>
    <fieldset class="showcase-filters__group showcase-filters__prices">
      <legend>Цена, коп.</legend>
      <label>
        От <input type="number" name="priceMin" min="0" step="100" :value="query.priceMin" />
      </label>
      <label>
        До <input type="number" name="priceMax" min="0" step="100" :value="query.priceMax" />
      </label>
    </fieldset>
    <div class="showcase-filters__actions">
      <button type="submit">Применить</button>
      <a href="?page=1&sort=price-asc">Сбросить</a>
    </div>
  </form>
</template>
