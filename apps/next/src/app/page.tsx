import type { Metadata } from 'next';
import Link from 'next/link';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import { homeContent } from '@nir3/benchmark-shared/home';
import '@nir3/styles/home.css';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Масла и технические жидкости — NIR3 Benchmark',
  description: 'Моторные масла, автохимия и расходные материалы для автомобиля',
};

export default function Home() {
  const { hero, categories, brands, benefits, steps, cta } = homeContent;
  return (
    <>
      <section className="legacy-hero" aria-label="Главные направления">
        <div className="legacy-container legacy-hero__grid">
          <article className="legacy-banner legacy-banner--oil">
            <picture className="legacy-banner__media">
              <source
                media="(max-width: 1100px)"
                srcSet="/design/images/banners/fullMotorOilBanner.webp"
              />
              <img
                src="/design/images/banners/motorOilBanner.svg"
                alt="Моторные масла"
                width="870"
                height="480"
                loading="eager"
                fetchPriority="high"
                elementtiming={elementTiming.media}
              />
            </picture>
            <h1 id="home-title" elementtiming={elementTiming.title}>
              {hero.title}
            </h1>
            <p>{hero.description}</p>
            <Link
              className="legacy-banner__button legacy-banner__button--yellow"
              href={hero.primaryLink.href}
              prefetch={false}
            >
              {hero.primaryLink.label}
            </Link>
          </article>
          <article className="legacy-banner legacy-banner--car">
            <h2>{hero.secondaryTitle}</h2>
            <Link
              className="legacy-banner__button legacy-banner__button--blue"
              href={hero.secondaryLink.href}
              prefetch={false}
            >
              {hero.secondaryLink.label}
            </Link>
          </article>
        </div>
      </section>
      <section className="legacy-categories" aria-labelledby="categories-title">
        <div className="legacy-container">
          <h2 id="categories-title" className="legacy-section-title legacy-section-title--light">
            Всё нужное в одном месте
          </h2>
          <ul className="legacy-category-grid">
            {categories.map((item) => (
              <li key={item.href}>
                <article className="legacy-category-card">
                  <h3>{item.name}</h3>
                  <img src={item.image} alt="" width="480" height="320" loading="lazy" />
                  <Link href={item.href} prefetch={false}>
                    {item.action}
                  </Link>
                </article>
              </li>
            ))}
          </ul>
          <div className="legacy-brands" aria-labelledby="brands-title">
            <h3 id="brands-title">Ассортимент моторных масел</h3>
            <ul>
              {brands.map((brand) => (
                <li key={brand.name}>
                  <span>
                    <img src={brand.image} alt="" width="110" height="70" loading="lazy" />
                  </span>
                  <strong>{brand.name}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section id="about" className="legacy-about" aria-labelledby="benefits-title">
        <div className="legacy-container">
          <h2 id="benefits-title" className="legacy-section-title">
            Почему масла и запчасти у нас?
          </h2>
          <div className="legacy-about__layout">
            <div className="legacy-about__content">
              <div className="legacy-research">
                <strong>Исследования, тесты, изучение</strong>
                <span>Проверяем характеристики и показываем качество моторного масла.</span>
              </div>
              <ul>
                {benefits.map((item) => (
                  <li key={item.title}>
                    <img src={item.icon} alt="" width="72" height="72" loading="lazy" />
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <img
              className="legacy-about__barrel"
              src="/design/images/about/barrel.webp"
              alt="Бочка моторного масла"
              width="600"
              height="600"
              loading="lazy"
            />
          </div>
        </div>
      </section>
      <section className="legacy-process" aria-labelledby="steps-title">
        <div className="legacy-container">
          <h2 id="steps-title" className="legacy-section-title">
            Как проходит подбор
          </h2>
          <ol className="legacy-mosaic">
            {steps.map((item, index) => (
              <li
                key={item.image}
                className={`legacy-mosaic__card legacy-mosaic__card--${item.tone}`}
              >
                <p>
                  <span>{index + 1}.</span> {item.before} <strong>{item.accent}</strong>{' '}
                  {item.after}
                </p>
                <img src={item.image} alt="" width="260" height="220" loading="lazy" />
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="legacy-cta" aria-labelledby="cta-title">
        <div className="legacy-container">
          <h2 id="cta-title">{cta.title}</h2>
          <p>{cta.text}</p>
          <Link href={cta.link.href} prefetch={false}>
            {cta.link.label}
          </Link>
        </div>
      </section>
    </>
  );
}
