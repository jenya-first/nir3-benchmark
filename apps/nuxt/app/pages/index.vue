<script setup lang="ts">
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import { homeContent } from '@nir3/benchmark-shared/home';
import '@nir3/styles/home.css';

const { hero, categories, brands, benefits, steps, cta } = homeContent;
useHead({
  title: 'Масла и технические жидкости — NIR3 Benchmark',
  meta: [
    {
      name: 'description',
      content: 'Моторные масла, автохимия и расходные материалы для автомобиля',
    },
  ],
});
</script>

<template>
  <section class="legacy-hero" aria-label="Главные направления">
    <div class="legacy-container legacy-hero__grid">
      <article class="legacy-banner legacy-banner--oil">
        <picture class="legacy-banner__media">
          <source
            media="(max-width: 1100px)"
            srcset="/design/images/banners/fullMotorOilBanner.webp"
          />
          <img
            src="/design/images/banners/motorOilBanner.svg"
            alt="Моторные масла"
            width="870"
            height="480"
            loading="eager"
            fetchpriority="high"
            :elementtiming="elementTiming.media"
          />
        </picture>
        <h1 id="home-title" :elementtiming="elementTiming.title">{{ hero.title }}</h1>
        <p>{{ hero.description }}</p>
        <NuxtLink
          class="legacy-banner__button legacy-banner__button--yellow"
          :to="hero.primaryLink.href"
        >
          {{ hero.primaryLink.label }}
        </NuxtLink>
      </article>
      <article class="legacy-banner legacy-banner--car">
        <h2>{{ hero.secondaryTitle }}</h2>
        <NuxtLink
          class="legacy-banner__button legacy-banner__button--blue"
          :to="hero.secondaryLink.href"
        >
          {{ hero.secondaryLink.label }}
        </NuxtLink>
      </article>
    </div>
  </section>
  <section class="legacy-categories" aria-labelledby="categories-title">
    <div class="legacy-container">
      <h2 id="categories-title" class="legacy-section-title legacy-section-title--light">
        Всё нужное в одном месте
      </h2>
      <ul class="legacy-category-grid">
        <li v-for="item in categories" :key="item.href">
          <article class="legacy-category-card">
            <h3>{{ item.name }}</h3>
            <img :src="item.image" alt="" width="480" height="320" loading="lazy" />
            <NuxtLink :to="item.href">{{ item.action }}</NuxtLink>
          </article>
        </li>
      </ul>
      <div class="legacy-brands" aria-labelledby="brands-title">
        <h3 id="brands-title">Ассортимент моторных масел</h3>
        <ul>
          <li v-for="brand in brands" :key="brand.name">
            <span>
              <img :src="brand.image" alt="" width="110" height="70" loading="lazy" />
            </span>
            <strong>{{ brand.name }}</strong>
          </li>
        </ul>
      </div>
    </div>
  </section>
  <section id="about" class="legacy-about" aria-labelledby="benefits-title">
    <div class="legacy-container">
      <h2 id="benefits-title" class="legacy-section-title">Почему масла и запчасти у нас?</h2>
      <div class="legacy-about__layout">
        <div class="legacy-about__content">
          <div class="legacy-research">
            <strong>Исследования, тесты, изучение</strong>
            <span>Проверяем характеристики и показываем качество моторного масла.</span>
          </div>
          <ul>
            <li v-for="item in benefits" :key="item.title">
              <img :src="item.icon" alt="" width="72" height="72" loading="lazy" />
              <div>
                <h3>{{ item.title }}</h3>
                <p>{{ item.text }}</p>
              </div>
            </li>
          </ul>
        </div>
        <img
          class="legacy-about__barrel"
          src="/design/images/about/barrel.webp"
          alt="Бочка моторного масла"
          width="600"
          height="600"
          loading="lazy"
        />
      </div>
    </div>
  </section>
  <section class="legacy-process" aria-labelledby="steps-title">
    <div class="legacy-container">
      <h2 id="steps-title" class="legacy-section-title">Как проходит подбор</h2>
      <ol class="legacy-mosaic">
        <li
          v-for="(item, index) in steps"
          :key="item.image"
          :class="['legacy-mosaic__card', `legacy-mosaic__card--${item.tone}`]"
        >
          <!-- prettier-ignore -->
          <p><span>{{ index + 1 }}.</span> {{ item.before }} <strong>{{ item.accent }}</strong> {{ item.after }}</p>
          <img :src="item.image" alt="" width="260" height="220" loading="lazy" />
        </li>
      </ol>
    </div>
  </section>
  <section class="legacy-cta" aria-labelledby="cta-title">
    <div class="legacy-container">
      <h2 id="cta-title">{{ cta.title }}</h2>
      <p>{{ cta.text }}</p>
      <NuxtLink :to="cta.link.href">{{ cta.link.label }}</NuxtLink>
    </div>
  </section>
</template>
