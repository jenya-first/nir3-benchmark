<script setup lang="ts">
import '@nir3/styles/mode-benchmark.css';

const { data } = await useBuildData('mode:ssg', ({ getBuildShowcasePage }, version) =>
  getBuildShowcasePage(version),
);
useHead({
  title: 'Nuxt SSG с гидратацией — NIR3 Benchmark',
  meta: [{ name: 'description', content: 'Контролируемый SSG-режим витрины' }],
});
</script>

<template>
  <ShowcaseModeApp :initial-data="data ?? null" mode="ssg" />
</template>
