<script setup lang="ts">
import '@nir3/styles/catalogs.css';

const route = useRoute('catalogs-slug');
const { data: catalog } = await useBuildData(
  `catalog:${route.params.slug}`,
  (fixtures, version) => {
    const found = fixtures
      .getBuildFixtureData(version)
      .catalogs.find((item) => item.slug === route.params.slug);
    if (!found) return null;
    return {
      name: found.name,
      description: found.description,
      children: [...found.children].sort((left, right) => left.id - right.id),
      showcases: [...found.showcases].sort((left, right) => left.id - right.id),
    };
  },
);
if (!catalog.value) throw createError({ statusCode: 404, message: 'Каталог не найден' });
useHead({
  title: `${catalog.value.name} — NIR3 Benchmark`,
  meta: [{ name: 'description', content: catalog.value.description }],
});
</script>

<template>
  <div v-if="catalog" class="catalog-page">
    <nav class="catalog-page__breadcrumb" aria-label="Хлебные крошки">
      <NuxtLink to="/">Главная</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink to="/catalogs">Каталоги</NuxtLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ catalog.name }}</span>
    </nav>
    <h1 class="catalog-page__title">{{ catalog.name }}</h1>
    <p class="catalog-page__intro">{{ catalog.description }}</p>
    <section
      v-if="catalog.children.length > 0"
      class="catalog-section"
      aria-labelledby="child-catalogs-title"
    >
      <h2 id="child-catalogs-title" class="catalog-section__title">Каталоги</h2>
      <ul class="catalog-grid" data-testid="child-catalog-grid">
        <li v-for="child in catalog.children" :key="child.id">
          <CatalogCard
            :href="`/catalogs/${child.slug}`"
            :name="child.name"
            :description="child.description"
            :image="child.image"
          />
        </li>
      </ul>
    </section>
    <section
      v-if="catalog.showcases.length > 0"
      class="catalog-section"
      aria-labelledby="showcases-title"
    >
      <h2 id="showcases-title" class="catalog-section__title">Витрины</h2>
      <ul class="catalog-grid" data-testid="showcase-grid">
        <li v-for="showcase in catalog.showcases" :key="showcase.id">
          <CatalogCard
            :href="`/showcases/${showcase.slug}`"
            :name="showcase.name"
            :description="showcase.description"
            :image="showcase.image"
            kind="showcase"
          />
        </li>
      </ul>
    </section>
    <p
      v-if="catalog.children.length === 0 && catalog.showcases.length === 0"
      class="catalog-page__empty"
    >
      В этом каталоге пока нет дочерних каталогов или витрин.
    </p>
  </div>
</template>
