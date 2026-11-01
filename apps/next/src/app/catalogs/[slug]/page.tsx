import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBuildFixtureData } from '@nir3/fixtures';
import CatalogCard from '../../../components/CatalogCard';
import { datasetVersion } from '../../../lib/env';
import '@nir3/styles/catalogs.css';

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;
export function generateStaticParams() {
  return getBuildFixtureData(datasetVersion).catalogs.map((catalog) => ({ slug: catalog.slug }));
}

function findCatalog(slug: string) {
  return getBuildFixtureData(datasetVersion).catalogs.find((catalog) => catalog.slug === slug);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const catalog = findCatalog((await params).slug);
  return catalog
    ? { title: `${catalog.name} — NIR3 Benchmark`, description: catalog.description }
    : {};
}

export default async function Category({ params }: { params: Params }) {
  const catalog = findCatalog((await params).slug);
  if (!catalog) notFound();
  const children = [...catalog.children].sort((left, right) => left.id - right.id);
  const showcases = [...catalog.showcases].sort((left, right) => left.id - right.id);
  const isEmpty = children.length === 0 && showcases.length === 0;
  return (
    <div className="catalog-page">
      <nav className="catalog-page__breadcrumb" aria-label="Хлебные крошки">
        <Link href="/" prefetch={false}>
          Главная
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalogs" prefetch={false}>
          Каталоги
        </Link>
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
      {isEmpty && (
        <p className="catalog-page__empty">
          В этом каталоге пока нет дочерних каталогов или витрин.
        </p>
      )}
    </div>
  );
}
