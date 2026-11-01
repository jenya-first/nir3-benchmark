import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import ProductGallery from '../../../components/product/ProductGallery';
import ProductPurchase from '../../../components/product/ProductPurchase';
import RecommendationCard from '../../../components/product/RecommendationCard';
import { loadProduct } from '../../../lib/server-api';
import '@nir3/styles/product.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

async function load({ params }: Props) {
  const { slug } = await params;
  try {
    const [product, recommendations] = await loadProduct(slug);
    return { slug, product, recommendations };
  } catch (error) {
    if (error instanceof BenchmarkApiError && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, product } = await load(props);
  return {
    title: `${product.title} — NIR3 Benchmark`,
    description: product.description,
    alternates: { canonical: `/products/${slug}` },
  };
}

const attributeValue = (value: string) =>
  value === 'true' ? 'Да' : value === 'false' ? 'Нет' : value;

export default async function Product(props: Props) {
  const { product, recommendations } = await load(props);
  return (
    <div className="product-page">
      <nav className="product-page__breadcrumb" aria-label="Хлебные крошки">
        <Link href="/" prefetch={false}>
          Главная
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/catalogs" prefetch={false}>
          Каталоги
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/showcases/${product.showcase.slug}`} prefetch={false}>
          {product.showcase.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.title}</span>
      </nav>
      <div className="product-page__grid">
        <ProductGallery images={product.gallery} />
        <article className="product-page__details">
          <h1 elementtiming={elementTiming.title}>{product.title}</h1>
          <section className="product-page__section" aria-labelledby="attributes-heading">
            <h2 id="attributes-heading">Характеристики</h2>
            <dl className="product-attributes">
              <div>
                <dt>Варианты</dt>
                <dd>{product.variants.map((variant) => variant.label).join(', ')}</dd>
              </div>
              {product.attributes.map((attribute) => (
                <div key={attribute.label}>
                  <dt>{attribute.label}</dt>
                  <dd>{attributeValue(attribute.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="product-page__section" aria-labelledby="description-heading">
            <h2 id="description-heading">Описание</h2>
            <p className="product-page__description">{product.description}</p>
          </section>
        </article>
        <aside className="product-page__aside">
          <ProductPurchase variants={product.variants} productType={product.showcase.productType} />
        </aside>
      </div>
      <section className="product-recommendations" aria-labelledby="recommendations-heading">
        <h2 id="recommendations-heading">Покупают в комплекте</h2>
        <div className="product-recommendations__grid">
          {recommendations.map((recommendation) => (
            <RecommendationCard key={recommendation.id} product={recommendation} />
          ))}
        </div>
      </section>
    </div>
  );
}
