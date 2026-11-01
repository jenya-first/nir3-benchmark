<!-- Page chrome of the application and of the error page, which Nuxt renders instead of app.vue. -->
<template>
  <a class="skip-link" href="#main-content">Перейти к содержимому</a>
  <div class="page-shell">
    <header class="legacy-header">
      <div class="legacy-header__top">
        <p class="legacy-header__address">
          <strong>СПБ,</strong> Шушары,<br />Московское шоссе 16, к. 5
        </p>
        <nav aria-label="Дополнительная навигация">
          <NuxtLink to="/catalogs">Каталоги</NuxtLink>
          <NuxtLink to="/#about">Покупателям</NuxtLink>
          <NuxtLink to="/#about">О магазине</NuxtLink>
        </nav>
        <p class="legacy-header__schedule">
          <strong>Масла и запчасти</strong>
          <span>Пн–Сб 9:00–18:00</span>
        </p>
      </div>
      <div class="legacy-header__center">
        <NuxtLink to="/" aria-label="Масло СПБ — главная">
          <img src="/design/icons/logoYellow.svg" alt="Масло СПБ" width="90" height="90" />
        </NuxtLink>
        <p>Профессиональный подбор автомасел и запчастей</p>
        <NuxtLink class="legacy-header__catalog-link" to="/catalogs">Открыть каталог</NuxtLink>
      </div>
      <nav class="legacy-header__bottom" aria-label="Основные витрины">
        <NuxtLink to="/showcases/motor-oils">Фасованные моторные масла</NuxtLink>
        <NuxtLink to="/showcases/motor-oils">Моторные масла на розлив</NuxtLink>
        <NuxtLink to="/showcases/oil-filters">Масляные фильтры</NuxtLink>
      </nav>
      <div class="legacy-header__mobile">
        <details>
          <summary aria-label="Открыть меню">
            <span></span>
            <span></span>
            <span></span>
          </summary>
          <nav>
            <NuxtLink to="/">Главная</NuxtLink>
            <NuxtLink to="/catalogs">Каталоги</NuxtLink>
            <NuxtLink to="/showcases/motor-oils">Моторные масла</NuxtLink>
            <NuxtLink to="/#about">О магазине</NuxtLink>
          </nav>
        </details>
        <NuxtLink to="/" aria-label="Масло СПБ — главная">
          <img src="/design/icons/spbow.svg" alt="Масло СПБ" width="352" height="88" />
        </NuxtLink>
        <NuxtLink to="/catalogs">Каталог</NuxtLink>
      </div>
    </header>
    <main id="main-content" class="main-content" tabindex="-1">
      <slot />
    </main>
    <footer class="legacy-footer">
      <div class="legacy-container">
        <div class="legacy-footer__grid">
          <nav aria-label="Меню в подвале">
            <h2>Меню</h2>
            <NuxtLink to="/">Главная</NuxtLink>
            <NuxtLink to="/catalogs">Каталоги</NuxtLink>
            <NuxtLink to="/#about">Покупателям</NuxtLink>
          </nav>
          <nav aria-label="Моторные масла">
            <h2>Моторные масла</h2>
            <NuxtLink to="/showcases/motor-oils">Фасованные масла</NuxtLink>
            <NuxtLink to="/showcases/motor-oils">Масла на розлив</NuxtLink>
            <NuxtLink to="/showcases/oil-filters">Масляные фильтры</NuxtLink>
          </nav>
          <div>
            <h2>О benchmark</h2>
            <p>Фиксированные данные, локальные ресурсы и воспроизводимый интерфейс.</p>
          </div>
          <div>
            <h2>Исследование</h2>
            <p>Сравнение производительности современных веб-фреймворков.</p>
          </div>
        </div>
        <p class="legacy-footer__copyright">
          © 2026 NIR3 Benchmark. Дизайн реконструирован по исходному магазину «Масло СПБ».
        </p>
      </div>
    </footer>
  </div>
</template>
