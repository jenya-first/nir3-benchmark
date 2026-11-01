import { Link } from 'react-router';
import type { CatalogSummary } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import Layout from '../components/Layout';
import CatalogCard from '../components/CatalogCard';
import CatalogLoading from '../components/CatalogLoading';
import { useCatalogData } from '../lib/useCatalogData';

export default function Catalogs() {
  const state = useCatalogData();
  return (
    <Layout
      title="Каталоги — NIR3 Benchmark"
      description="Каталоги автомобильных масел, запчастей и сопутствующих товаров"
      pageId="catalogs"
    >
      <div className="catalog-page">
        <nav className="catalog-page__breadcrumb" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Каталоги</span>
        </nav>
        <h1 className="catalog-page__title" elementtiming={elementTiming.title}>
          Каталоги
        </h1>
        {state.status === 'loading' && <CatalogLoading />}
        {state.status === 'error' && (
          <p role="alert">Не удалось загрузить каталоги. Попробуйте обновить страницу.</p>
        )}
        {state.status === 'ready' && (
          <ul className="catalog-grid" data-testid="catalog-grid">
            {[...(state.data as CatalogSummary[])]
              .sort((a, b) => a.id - b.id)
              .map((catalog, index) => (
                <li key={catalog.id}>
                  <CatalogCard
                    href={`/catalogs/${catalog.slug}`}
                    name={catalog.name}
                    description={catalog.description}
                    image={catalog.image}
                    timing={index === 0 ? elementTiming.media : undefined}
                  />
                </li>
              ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
