import { Link } from 'react-router';
export default function Pagination({
  page,
  pageCount,
  hrefForPage,
}: {
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="showcase-pagination" aria-label="Страницы товаров">
      {page > 1 && (
        <Link className="showcase-pagination__direction" rel="prev" to={hrefForPage(page - 1)}>
          ← Назад
        </Link>
      )}
      <ol>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
          <li key={item}>
            {item === page ? (
              <span aria-current="page">{item}</span>
            ) : (
              <Link to={hrefForPage(item)}>{item}</Link>
            )}
          </li>
        ))}
      </ol>
      {page < pageCount && (
        <Link className="showcase-pagination__direction" rel="next" to={hrefForPage(page + 1)}>
          Вперёд →
        </Link>
      )}
    </nav>
  );
}
