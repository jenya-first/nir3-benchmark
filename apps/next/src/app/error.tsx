'use client';

// Renders failed request-time pages, for example when the benchmark API is unavailable.
export default function ErrorPage() {
  return (
    <section className="status-page" data-testid="page-error">
      <title>Ошибка сервера — NIR3 Benchmark</title>
      <h1>Не удалось открыть страницу</h1>
      <p>Сервер не смог обработать запрос. Повторите попытку позже.</p>
      <p>
        <a href="/">Вернуться на главную</a>
      </p>
    </section>
  );
}
