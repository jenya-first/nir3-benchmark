import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';

function SiteHeader() {
  return (
    <header className="legacy-header">
      <div className="legacy-header__top">
        <p className="legacy-header__address">
          <strong>СПБ,</strong> Шушары,
          <br />
          Московское шоссе 16, к. 5
        </p>
        <nav aria-label="Дополнительная навигация">
          <Link to="/catalogs">Каталоги</Link>
          <Link to="/#about">Покупателям</Link>
          <Link to="/#about">О магазине</Link>
        </nav>
        <p className="legacy-header__schedule">
          <strong>Масла и запчасти</strong>
          <span>Пн–Сб 9:00–18:00</span>
        </p>
      </div>
      <div className="legacy-header__center">
        <Link to="/" aria-label="Масло СПБ — главная">
          <img src="/design/icons/logoYellow.svg" alt="Масло СПБ" width="90" height="90" />
        </Link>
        <p>Профессиональный подбор автомасел и запчастей</p>
        <Link className="legacy-header__catalog-link" to="/catalogs">
          Открыть каталог
        </Link>
      </div>
      <nav className="legacy-header__bottom" aria-label="Основные витрины">
        <Link to="/showcases/motor-oils">Фасованные моторные масла</Link>
        <Link to="/showcases/motor-oils">Моторные масла на розлив</Link>
        <Link to="/showcases/oil-filters">Масляные фильтры</Link>
      </nav>
      <div className="legacy-header__mobile">
        <details>
          <summary aria-label="Открыть меню">
            <span />
            <span />
            <span />
          </summary>
          <nav>
            <Link to="/">Главная</Link>
            <Link to="/catalogs">Каталоги</Link>
            <Link to="/showcases/motor-oils">Моторные масла</Link>
            <Link to="/#about">О магазине</Link>
          </nav>
        </details>
        <Link to="/" aria-label="Масло СПБ — главная">
          <img src="/design/icons/spbow.svg" alt="Масло СПБ" width="352" height="88" />
        </Link>
        <Link to="/catalogs">Каталог</Link>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="legacy-footer">
      <div className="legacy-container">
        <div className="legacy-footer__grid">
          <nav aria-label="Меню в подвале">
            <h2>Меню</h2>
            <Link to="/">Главная</Link>
            <Link to="/catalogs">Каталоги</Link>
            <Link to="/#about">Покупателям</Link>
          </nav>
          <nav aria-label="Моторные масла">
            <h2>Моторные масла</h2>
            <Link to="/showcases/motor-oils">Фасованные масла</Link>
            <Link to="/showcases/motor-oils">Масла на розлив</Link>
            <Link to="/showcases/oil-filters">Масляные фильтры</Link>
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
        <p className="legacy-footer__copyright">
          © 2026 NIR3 Benchmark. Дизайн реконструирован по исходному магазину «Масло СПБ».
        </p>
      </div>
    </footer>
  );
}

interface Props {
  title: string;
  description: string;
  pageId: string;
  children: ReactNode;
  canonicalUrl?: string;
}

export default function Layout({ title, description, pageId, children, canonicalUrl }: Props) {
  useEffect(() => {
    document.documentElement.dataset.benchmarkPage = pageId;
    document.documentElement.dataset.renderMode = 'csr';
  }, [pageId]);
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <a className="skip-link" href="#main-content">
        Перейти к содержимому
      </a>
      <div className="page-shell">
        <SiteHeader />
        <main id="main-content" className="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
