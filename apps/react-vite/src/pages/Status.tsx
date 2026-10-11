import { Link } from 'react-router';
import Layout from '../components/Layout';

export function NotFound() {
  return (
    <Layout
      title="Страница не найдена — NIR3 Benchmark"
      description="Запрошенная страница не существует"
      pageId="not-found"
    >
      <section className="status-page">
        <h1>Страница не найдена</h1>
        <p>Проверьте адрес или вернитесь на главную страницу.</p>
        <p>
          <Link to="/">Вернуться на главную</Link>
        </p>
      </section>
    </Layout>
  );
}
