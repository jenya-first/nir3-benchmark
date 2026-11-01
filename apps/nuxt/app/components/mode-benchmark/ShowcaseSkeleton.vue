<script setup lang="ts">
const { mode } = defineProps<{ mode: string }>();
</script>

<!-- Shared loading markup: prerendered by the CSR page and rendered by the app in the browser. -->
<template>
  <div
    class="mode-skeleton"
    :data-render-mode="mode"
    data-testid="mode-skeleton"
    aria-label="Загрузка витрины"
  >
    <div class="mode-skeleton__header"></div>
    <div class="mode-skeleton__body">
      <div class="mode-skeleton__filters"></div>
      <div class="mode-skeleton__grid">
        <span v-for="index in 24" :key="index"></span>
      </div>
    </div>
  </div>
</template>
