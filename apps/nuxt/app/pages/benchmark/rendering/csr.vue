<script setup lang="ts">
import '@nir3/styles/mode-benchmark.css';

useHead({
  title: 'Nuxt CSR — NIR3 Benchmark',
  meta: [{ name: 'description', content: 'Контролируемый CSR-режим витрины' }],
});
</script>

<!-- The CSR boundary: the prerendered page holds only the skeleton, the browser loads the app. -->
<template>
  <ClientOnly>
    <LazyShowcaseModeApp :initial-data="null" mode="csr" />
    <template #fallback>
      <ShowcaseSkeleton mode="csr" />
    </template>
  </ClientOnly>
</template>
