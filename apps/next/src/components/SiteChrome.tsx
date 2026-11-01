import Link from 'next/link';

// Navigation never prefetches; every route is loaded only when the user follows a link.
export function SiteHeader() {
  return (
    <header className="legacy-header">
      <div className="legacy-header__top">
        <p className="legacy-header__address">
          <strong>СПБ,</strong> Шушары,
          <br />
          Московское шоссе 16, к. 5
        </p>
        <nav aria-label="Дополнительная навигация">
          <Link href="/catalogs" prefetch={false}>
            Каталоги
          </Link>
          <Link href="/#about" prefetch={false}>
            Покупателям
          </Link>
          <Link href="/#about" prefetch={false}>
            О магазине
          </Link>
        </nav>
        <p className="legacy-header__schedule">
          <strong>Масла и запчасти</strong>
          <span>Пн–Сб 9:00–18:00</span>
        </p>
      </div>
      <div className="legacy-header__center">
        <Link href="/" prefetch={false} aria-label="Масло СПБ — главная">
          <img src="/design/icons/logoYellow.svg" alt="Масло СПБ" width="90" height="90" />
        </Link>
        <p>Профессиональный подбор автомасел и запчастей</p>
        <Link className="legacy-header__catalog-link" href="/catalogs" prefetch={false}>
          Открыть каталог
        </Link>
      </div>
      <nav className="legacy-header__bottom" aria-label="Основные витрины">
        <Link href="/showcases/motor-oils" prefetch={false}>
          Фасованные моторные масла
        </Link>
        <Link href="/showcases/motor-oils" prefetch={false}>
          Моторные масла на розлив
        </Link>
        <Link href="/showcases/oil-filters" prefetch={false}>
          Масляные фильтры
        </Link>
      </nav>
      <div className="legacy-header__mobile">
        <details>
          <summary aria-label="Открыть меню">
            <span />
            <span />
            <span />
          </summary>
          <nav>
            <Link href="/" prefetch={false}>
              Главная
            </Link>
            <Link href="/catalogs" prefetch={false}>
              Каталоги
            </Link>
            <Link href="/showcases/motor-oils" prefetch={false}>
              Моторные масла
            </Link>
            <Link href="/#about" prefetch={false}>
              О магазине
            </Link>
          </nav>
        </details>
        <Link href="/" prefetch={false} aria-label="Масло СПБ — главная">
          <img src="/design/icons/spbow.svg" alt="Масло СПБ" width="352" height="88" />
        </Link>
        <Link href="/catalogs" prefetch={false}>
          Каталог
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="legacy-footer">
      <div className="legacy-container">
        <div className="legacy-footer__grid">
          <nav aria-label="Меню в подвале">
            <h2>Меню</h2>
            <Link href="/" prefetch={false}>
              Главная
            </Link>
            <Link href="/catalogs" prefetch={false}>
              Каталоги
            </Link>
            <Link href="/#about" prefetch={false}>
              Покупателям
            </Link>
          </nav>
          <nav aria-label="Моторные масла">
            <h2>Моторные масла</h2>
            <Link href="/showcases/motor-oils" prefetch={false}>
              Фасованные масла
            </Link>
            <Link href="/showcases/motor-oils" prefetch={false}>
              Масла на розлив
            </Link>
            <Link href="/showcases/oil-filters" prefetch={false}>
              Масляные фильтры
            </Link>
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
