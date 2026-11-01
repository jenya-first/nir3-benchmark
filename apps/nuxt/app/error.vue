<script setup lang="ts">
import type { NuxtError } from '#app';
import '@nir3/styles/showcase.css';
import '@nir3/styles/product.css';
import '@nir3/styles/mode-benchmark.css';

// Pages pass the error kind, title and message in `data`; other errors are 404 or server errors.
const { error } = defineProps<{ error: NuxtError<{ kind?: string; title?: string }> }>();
const kind = computed(() => error.data?.kind);
const notFound = computed(() => error.statusCode === 404);
const title = computed(
  () =>
    error.data?.title ?? (notFound.value ? 'Страница не найдена' : 'Не удалось открыть страницу'),
);
useHead({ title: computed(() => `${title.value} — NIR3 Benchmark`) });
</script>

<template>
  <SiteChrome>
    <section
      v-if="kind === 'showcase' || kind === 'product'"
      :class="`${kind}-error`"
      :data-testid="`${kind}-error`"
    >
      <p :class="`${kind}-error__code`">Ошибка {{ error.statusCode }}</p>
      <h1>{{ title }}</h1>
      <p>{{ error.message }}</p>
      <NuxtLink to="/catalogs">Вернуться в каталоги</NuxtLink>
    </section>
    <section v-else-if="kind === 'mode'" class="mode-error">
      <h1>Витрина временно недоступна</h1>
      <p>Не удалось получить данные benchmark API.</p>
    </section>
    <section v-else-if="notFound" class="status-page">
      <h1>Страница не найдена</h1>
      <p>Проверьте адрес или вернитесь на главную страницу.</p>
      <p><NuxtLink to="/">Вернуться на главную</NuxtLink></p>
    </section>
    <section v-else class="status-page" data-testid="page-error">
      <h1>Не удалось открыть страницу</h1>
      <p>Сервер не смог обработать запрос. Повторите попытку позже.</p>
      <p><NuxtLink to="/">Вернуться на главную</NuxtLink></p>
    </section>
  </SiteChrome>
</template>
