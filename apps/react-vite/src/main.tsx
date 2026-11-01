import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import '@nir3/styles/reset.css';
import '@nir3/styles/tokens.css';
import '@nir3/styles/layout.css';
import '@nir3/styles/home.css';
import '@nir3/styles/catalogs.css';
import '@nir3/styles/showcase.css';
import '@nir3/styles/product.css';
import '@nir3/styles/mode-benchmark.css';
import '@nir3/styles/islands.css';
import './loading.css';

const root = document.getElementById('root');
if (!root) throw new Error('The CSR mount element is missing.');
createRoot(root).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
