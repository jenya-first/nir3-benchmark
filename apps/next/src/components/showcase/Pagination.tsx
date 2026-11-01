import Link from 'next/link';

interface Props {
  page: number;
  pageCount: number;
  hrefForPage: (page: number) => string;
}

export default function Pagination({ page, pageCount, hrefForPage }: Props) {
  if (pageCount <= 1) return null;
  return (
    <nav className="showcase-pagination" aria-label="Страницы товаров">
      {page > 1 && (
        <Link
          className="showcase-pagination__direction"
          rel="prev"
          href={hrefForPage(page - 1)}
          prefetch={false}
        >
          ← Назад
        </Link>
      )}
      <ol>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
          <li key={item}>
            {item === page ? (
              <span aria-current="page">{item}</span>
            ) : (
              <Link href={hrefForPage(item)} prefetch={false}>
                {item}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {page < pageCount && (
        <Link
          className="showcase-pagination__direction"
          rel="next"
          href={hrefForPage(page + 1)}
          prefetch={false}
        >
          Вперёд →
        </Link>
      )}
    </nav>
  );
}
