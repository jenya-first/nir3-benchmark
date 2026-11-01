import type { Metadata } from 'next';
import Link from 'next/link';
import { getBuildFixtureData } from '@nir3/fixtures';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import CatalogCard from '../../components/CatalogCard';
import { datasetVersion } from '../../lib/env';
import '@nir3/styles/catalogs.css';

export const dynamic = 'force-static';
export const metadata: Metadata = {
  title: 'Каталоги — NIR3 Benchmark',
  description: 'Каталоги автомобильных масел, запчастей и сопутствующих товаров',
};

export default function Catalogs() {
  const catalogs = [...getBuildFixtureData(datasetVersion).catalogs].sort(
    (left, right) => left.id - right.id,
  );
  return (
    <div className="catalog-page">
      <nav className="catalog-page__breadcrumb" aria-label="Хлебные крошки">
        <Link href="/" prefetch={false}>
          Главная
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Каталоги</span>
      </nav>
      <h1 className="catalog-page__title" elementtiming={elementTiming.title}>
        Каталоги
      </h1>
      <ul className="catalog-grid" data-testid="catalog-grid">
        {catalogs.map((catalog, index) => (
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
    </div>
  );
}
