<script setup lang="ts">
const { page, pageCount, hrefForPage } = defineProps<{
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
}>();
const pages = computed(() => Array.from({ length: pageCount }, (_, index) => index + 1));
</script>

<template>
  <nav v-if="pageCount > 1" class="showcase-pagination" aria-label="Страницы товаров">
    <NuxtLink
      v-if="page > 1"
      class="showcase-pagination__direction"
      rel="prev"
      :to="hrefForPage(page - 1)"
    >
      ← Назад
    </NuxtLink>
    <ol>
      <li v-for="item in pages" :key="item">
        <span v-if="item === page" aria-current="page">{{ item }}</span>
        <NuxtLink v-else :to="hrefForPage(item)">{{ item }}</NuxtLink>
      </li>
    </ol>
    <NuxtLink
      v-if="page < pageCount"
      class="showcase-pagination__direction"
      rel="next"
      :to="hrefForPage(page + 1)"
    >
      Вперёд →
    </NuxtLink>
  </nav>
</template>
