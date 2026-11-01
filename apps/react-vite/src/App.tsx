import { useEffect } from 'react';
import { Route, Routes, useLocation, useParams } from 'react-router';
import Home from './pages/Home';
import Showcase from './pages/Showcase';
import Product from './pages/Product';
import RenderingCsr from './pages/RenderingCsr';
import Catalogs from './pages/Catalogs';
import Category from './pages/Category';
import Islands from './pages/Islands';
import { NotFound } from './pages/Status';

function CategoryRoute() {
  const { slug } = useParams();
  return slug ? <Category key={slug} slug={slug} /> : <NotFound />;
}

function ShowcaseRoute() {
  const { slug } = useParams();
  const { search } = useLocation();
  return slug ? <Showcase key={slug + search} slug={slug} search={search} /> : <NotFound />;
}
function ProductRoute() {
  const { slug } = useParams();
  return slug ? <Product key={slug} slug={slug} /> : <NotFound />;
}
function IslandsRoute() {
  const { variant } = useParams();
  return variant ? <Islands key={variant} slug={variant} /> : <NotFound />;
}
function RouteScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <RouteScroll />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/catalogs" element={<Catalogs />} />
        <Route path="/catalogs/:slug" element={<CategoryRoute />} />
        <Route path="/showcases/:slug" element={<ShowcaseRoute />} />
        <Route path="/products/:slug" element={<ProductRoute />} />
        <Route path="/benchmark/rendering/csr" element={<RenderingCsr />} />
        <Route path="/benchmark/islands/:variant" element={<IslandsRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
