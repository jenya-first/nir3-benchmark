import { Link } from 'react-router';
import type { CatalogDetail } from '@nir3/benchmark-shared/api/types';
import Layout from '../components/Layout';
import CatalogCard from '../components/CatalogCard';
import CatalogLoading from '../components/CatalogLoading';
import { useCatalogData } from '../lib/useCatalogData';
import { NotFound } from './Status';

export default function Category({ slug }: { slug: string }) {
  const state = useCatalogData(slug);
  if (state.status === 'error' && state.notFound) return <NotFound />;
  if (state.status !== 'ready') {
    return (
      <Layout
        title="Каталог — NIR3 Benchmark"
        description="Каталог товаров"
        pageId="catalog-detail"
      >
        <div className="catalog-page">
          {state.status === 'loading' ? (
            <CatalogLoading />
          ) : (
            <p role="alert">Не удалось загрузить каталог. Попробуйте обновить страницу.</p>
          )}
        </div>
      </Layout>
    );
  }
  const catalog = state.data as CatalogDetail;
  const children = [...catalog.children].sort((a, b) => a.id - b.id);
  const showcases = [...catalog.showcases].sort((a, b) => a.id - b.id);
  return (
    <Layout
      title={`${catalog.name} — NIR3 Benchmark`}
      description={catalog.description}
      pageId="catalog-detail"
    >
      <div className="catalog-page">
        <nav className="catalog-page__breadcrumb" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <Link to="/catalogs">Каталоги</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{catalog.name}</span>
        </nav>
        <h1 className="catalog-page__title">{catalog.name}</h1>
        <p className="catalog-page__intro">{catalog.description}</p>
        {children.length > 0 && (
          <section className="catalog-section" aria-labelledby="child-catalogs-title">
            <h2 id="child-catalogs-title" className="catalog-section__title">
              Каталоги
            </h2>
            <ul className="catalog-grid" data-testid="child-catalog-grid">
              {children.map((child) => (
                <li key={child.id}>
                  <CatalogCard
                    href={`/catalogs/${child.slug}`}
                    name={child.name}
                    description={child.description}
                    image={child.image}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        {showcases.length > 0 && (
          <section className="catalog-section" aria-labelledby="showcases-title">
            <h2 id="showcases-title" className="catalog-section__title">
              Витрины
            </h2>
            <ul className="catalog-grid" data-testid="showcase-grid">
              {showcases.map((showcase) => (
                <li key={showcase.id}>
                  <CatalogCard
                    href={`/showcases/${showcase.slug}`}
                    name={showcase.name}
                    description={showcase.description}
                    image={showcase.image}
                    kind="showcase"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        {children.length === 0 && showcases.length === 0 && (
          <p className="catalog-page__empty">
            В этом каталоге пока нет дочерних каталогов или витрин.
          </p>
        )}
      </div>
    </Layout>
  );
}
