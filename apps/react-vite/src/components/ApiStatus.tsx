import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { ShowcaseQueryError } from '@nir3/benchmark-shared/api/query';
import Layout from './Layout';

export function ApiLoading({ kind }: { kind: 'showcase' | 'product' }) {
  const title = kind === 'showcase' ? 'Витрина' : 'Товар';
  return (
    <Layout title={`${title} — NIR3 Benchmark`} description="Загрузка данных" pageId={kind}>
      <section
        className="status-page"
        data-testid={`${kind}-loading`}
        role="status"
        aria-busy="true"
      >
        <h1>{title}</h1>
        <p>Загрузка данных…</p>
      </section>
    </Layout>
  );
}

export function apiError(kind: 'showcase' | 'product', error: unknown) {
  if (error instanceof ShowcaseQueryError)
    return {
      status: 400,
      errorTitle: 'Некорректные параметры витрины',
      errorMessage: error.message,
    };
  const missing = error instanceof BenchmarkApiError && error.status === 404;
  return {
    status: missing ? 404 : error instanceof BenchmarkApiError && error.status === 400 ? 400 : 502,
    errorTitle:
      kind === 'showcase'
        ? missing
          ? 'Витрина не найдена'
          : 'Витрина временно недоступна'
        : missing
          ? 'Товар не найден'
          : 'Товар временно недоступен',
    errorMessage: missing
      ? `Запрошенн${kind === 'showcase' ? 'ая витрина отсутствует' : 'ый товар отсутствует'} в наборе данных.`
      : 'Не удалось получить данные от benchmark API.',
  };
}
