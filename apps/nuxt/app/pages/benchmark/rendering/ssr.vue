<script setup lang="ts">
import '@nir3/styles/mode-benchmark.css';

const { data, error } = await useAsyncData('mode:ssr', () =>
  useBenchmarkApi().getShowcase('motor-oils', {
    page: 1,
    pageSize: 24,
    sort: 'price-asc',
    quality: [],
    viscosity: [],
    brand: [],
  }),
);
if (error.value)
  throw createError({
    statusCode: 502,
    message: 'Не удалось получить данные benchmark API.',
    data: { kind: 'mode', title: 'Витрина временно недоступна' },
  });
useHead({
  title: 'Nuxt SSR с гидратацией — NIR3 Benchmark',
  meta: [{ name: 'description', content: 'Контролируемый SSR-режим витрины' }],
});
</script>

<template>
  <ShowcaseModeApp :initial-data="data ?? null" mode="ssr" />
</template>
