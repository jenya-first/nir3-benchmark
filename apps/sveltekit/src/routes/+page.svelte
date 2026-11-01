<script lang="ts">
  import { elementTiming } from '@nir3/benchmark-shared/element-timing';
  import { homeContent } from '@nir3/benchmark-shared/home';
  import '@nir3/styles/home.css';

  const { hero, categories, brands, benefits, steps, cta } = homeContent;
</script>

<svelte:head>
  <title>Масла и технические жидкости — NIR3 Benchmark</title>
  <meta
    name="description"
    content="Моторные масла, автохимия и расходные материалы для автомобиля"
  />
</svelte:head>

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
          elementtiming={elementTiming.media}
        />
      </picture>
      <h1 id="home-title" elementtiming={elementTiming.title}>{hero.title}</h1>
      <p>{hero.description}</p>
      <a class="legacy-banner__button legacy-banner__button--yellow" href={hero.primaryLink.href}
        >{hero.primaryLink.label}</a
      >
    </article>
    <article class="legacy-banner legacy-banner--car">
      <h2>{hero.secondaryTitle}</h2>
      <a class="legacy-banner__button legacy-banner__button--blue" href={hero.secondaryLink.href}
        >{hero.secondaryLink.label}</a
      >
    </article>
  </div>
</section>
<section class="legacy-categories" aria-labelledby="categories-title">
  <div class="legacy-container">
    <h2 id="categories-title" class="legacy-section-title legacy-section-title--light">
      Всё нужное в одном месте
    </h2>
    <ul class="legacy-category-grid">
      {#each categories as item (item.href)}
        <li>
          <article class="legacy-category-card">
            <h3>{item.name}</h3>
            <img src={item.image} alt="" width="480" height="320" loading="lazy" />
            <a href={item.href}>{item.action}</a>
          </article>
        </li>
      {/each}
    </ul>
    <div class="legacy-brands" aria-labelledby="brands-title">
      <h3 id="brands-title">Ассортимент моторных масел</h3>
      <ul>
        {#each brands as brand (brand.name)}
          <li>
            <span>
              <img src={brand.image} alt="" width="110" height="70" loading="lazy" />
            </span>
            <strong>{brand.name}</strong>
          </li>
        {/each}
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
          <strong>Исследования, тесты, изучение</strong><span
            >Проверяем характеристики и показываем качество моторного масла.</span
          >
        </div>
        <ul>
          {#each benefits as item (item.title)}
            <li>
              <img src={item.icon} alt="" width="72" height="72" loading="lazy" />
              <div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          {/each}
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
      {#each steps as item, index (item.image)}
        <li class={['legacy-mosaic__card', `legacy-mosaic__card--${item.tone}`]}>
          <p>
            <span>{index + 1}.</span>
            {item.before} <strong>{item.accent}</strong>
            {item.after}
          </p>
          <img src={item.image} alt="" width="260" height="220" loading="lazy" />
        </li>
      {/each}
    </ol>
  </div>
</section>
<section class="legacy-cta" aria-labelledby="cta-title">
  <div class="legacy-container">
    <h2 id="cta-title">{cta.title}</h2>
    <p>{cta.text}</p>
    <a href={cta.link.href}>{cta.link.label}</a>
  </div>
</section>
