import { Link } from 'react-router';
import type { ProductCard, ProductDetail } from '@nir3/benchmark-shared/api/types';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';
import Layout from '../components/Layout';
import ProductGalleryIsland from '../components/ProductGalleryIsland';
import ProductPurchaseIsland from '../components/ProductPurchaseIsland';
import RecommendationCard from '../components/RecommendationCard';
import { useApiData } from '../lib/useApiData';
import { ApiLoading, apiError } from '../components/ApiStatus';
const attributeValue = (value: string) =>
  value === 'true' ? 'Да' : value === 'false' ? 'Нет' : value;
export default function Product({ slug }: { slug: string }) {
  const state = useApiData<[ProductDetail, ProductCard[]]>(slug, (client) =>
    Promise.all([client.getProduct(slug), client.getRecommendations(slug)]),
  );
  if (state.kind === 'loading') return <ApiLoading kind="product" />;
  const [product, recommendations] = state.kind === 'ready' ? state.data : [null, []];
  const primaryVariant = product?.variants[0];
  const { status, errorTitle, errorMessage } = apiError(
    'product',
    state.kind === 'error' ? state.error : null,
  );
  return (
    <Layout
      title={product ? `${product.title} — NIR3 Benchmark` : `${errorTitle} — NIR3 Benchmark`}
      description={product?.description ?? errorMessage}
      pageId="product"
      canonicalUrl={`/products/${slug}`}
    >
      {product && primaryVariant ? (
        <div className="product-page" data-testid="product-ready">
          <nav className="product-page__breadcrumb" aria-label="Хлебные крошки">
            <>
              <Link to="/">Главная</Link>
              <span aria-hidden="true">/</span>
              <Link to="/catalogs">Каталоги</Link>
              <span aria-hidden="true">/</span>
              <Link to={`/showcases/${product.showcase.slug}`}>{product.showcase.name}</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{product.title}</span>
            </>
          </nav>
          <div className="product-page__grid">
            <ProductGalleryIsland images={product.gallery} />
            <article className="product-page__details">
              <h1 elementtiming={elementTiming.title}>{product.title}</h1>
              <section className="product-page__section" aria-labelledby="attributes-heading">
                <>
                  <h2 id="attributes-heading">Характеристики</h2>
                  <dl className="product-attributes">
                    <div>
                      <>
                        <dt>Варианты</dt>
                        <dd>{product.variants.map((variant) => variant.label).join(', ')}</dd>
                      </>
                    </div>
                    {product.attributes.map((attribute) => (
                      <div key={attribute.label}>
                        <dt>{attribute.label}</dt>
                        <dd>{attributeValue(attribute.value)}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              </section>
              <section className="product-page__section" aria-labelledby="description-heading">
                <>
                  <h2 id="description-heading">Описание</h2>
                  <p className="product-page__description">{product.description}</p>
                </>
              </section>
            </article>
            <aside className="product-page__aside">
              <ProductPurchaseIsland
                variants={product.variants}
                productType={product.showcase.productType}
              />
            </aside>
          </div>
          <section className="product-recommendations" aria-labelledby="recommendations-heading">
            <>
              <h2 id="recommendations-heading">Покупают в комплекте</h2>
              <div className="product-recommendations__grid">
                {recommendations.map((recommendation) => (
                  <RecommendationCard key={recommendation.id} product={recommendation} />
                ))}
              </div>
            </>
          </section>
        </div>
      ) : (
        <section className="product-error" data-testid="product-error">
          <>
            <p className="product-error__code">Ошибка {status}</p>
            <h1>{errorTitle}</h1>
            <p>{errorMessage}</p>
            <Link to="/catalogs">Вернуться в каталоги</Link>
          </>
        </section>
      )}
    </Layout>
  );
}
