export default function CatalogLoading() {
  return (
    <div data-testid="catalog-loading" aria-busy="true">
      <p role="status">Загрузка каталога…</p>
      <ul className="catalog-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="catalog-loading-card">
            <span />
            <span />
          </li>
        ))}
      </ul>
    </div>
  );
}
