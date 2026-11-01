import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="status-page">
      <title>Страница не найдена — NIR3 Benchmark</title>
      <h1>Страница не найдена</h1>
      <p>Проверьте адрес или вернитесь на главную страницу.</p>
      <p>
        <Link href="/" prefetch={false}>
          Вернуться на главную
        </Link>
      </p>
    </section>
  );
}
