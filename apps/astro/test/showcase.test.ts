import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { formatRubles } from '../src/lib/formatting/money.js';

test('formats integer minor units as Russian rubles', () => {
  const formatted = formatRubles(75000).replaceAll('\u00a0', ' ');
  assert.equal(formatted, '750 ₽');
});

test('showcase route is SSR and performs one initial showcase request', async () => {
  const source = await readFile(
    new URL('../src/pages/showcases/[slug].astro', import.meta.url),
    'utf8',
  );
  assert.match(source, /export const prerender = false/);
  assert.equal(source.match(/await serverApi\.getShowcase/g)?.length, 1);
  assert.doesNotMatch(source, /client:/);
  assert.doesNotMatch(source, /SWR|useEffect|fetch\(/);
});

test('product card exposes stable benchmark selectors and readable slug links', async () => {
  const source = await readFile(
    new URL('../src/components/showcase/ProductCard.astro', import.meta.url),
    'utf8',
  );
  assert.match(source, /data-product-id/);
  assert.match(source, /data-testid="product-card"/);
  assert.match(source, /\/products\/\$\{product\.slug\}/);
});
