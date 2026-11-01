import Link from 'next/link';

export default function ShowcaseNotFound() {
  return (
    <section className="showcase-error" data-testid="showcase-error">
      <title>Витрина не найдена — NIR3 Benchmark</title>
      <p className="showcase-error__code">Ошибка 404</p>
      <h1>Витрина не найдена</h1>
      <p>Запрошенная витрина отсутствует в наборе данных.</p>
      <Link href="/catalogs" prefetch={false}>
        Вернуться в каталоги
      </Link>
    </section>
  );
}
