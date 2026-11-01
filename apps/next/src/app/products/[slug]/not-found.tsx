import Link from 'next/link';

export default function ProductNotFound() {
  return (
    <section className="product-error" data-testid="product-error">
      <title>Товар не найден — NIR3 Benchmark</title>
      <p className="product-error__code">Ошибка 404</p>
      <h1>Товар не найден</h1>
      <p>Запрошенный товар отсутствует в наборе данных.</p>
      <Link href="/catalogs" prefetch={false}>
        Вернуться в каталоги
      </Link>
    </section>
  );
}
