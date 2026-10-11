import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getBuildShowcasePage } from '../src/lib/repository/build-repository.js';

test('build showcase creates the canonical 24-card first page', () => {
  const data = getBuildShowcasePage('1.0.1');
  assert.equal(data.showcase.slug, 'motor-oils');
  assert.equal(data.products.items.length, 24);
  assert.equal(data.products.total, 48);
  assert.equal(data.sort, 'price-asc');
});

test('render mode routes use one component with the required directives', async () => {
  const [ssg, ssr, csr] = await Promise.all(
    ['ssg', 'ssr', 'csr'].map((mode) =>
      readFile(new URL(`../src/pages/benchmark/rendering/${mode}.astro`, import.meta.url), 'utf8'),
    ),
  );
  for (const source of [ssg, ssr, csr]) assert.match(source, /ShowcaseModeApp/);
  assert.match(ssg, /export const prerender = true/);
  assert.match(ssg, /initialData=\{initialData\}[^>]+client:load/);
  assert.match(ssr, /export const prerender = false/);
  assert.match(ssr, /X-Render-Mode/);
  assert.match(ssr, /initialData=\{initialData\}[^>]+client:load/);
  assert.match(csr, /export const prerender = true/);
  assert.match(csr, /initialData=\{null\}[^>]+client:only="react"/);
});

test('common mode app skips initial fetch when initial data exists', async () => {
  const source = await readFile(
    new URL('../src/components/mode-benchmark/ShowcaseModeApp.tsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /if \(initialData === null && !initialRequestStarted\.current\)/);
  assert.match(source, /createBrowserApiClient\(/);
  assert.equal(source.match(/function ShowcaseModeApp/g)?.length, 1);
  assert.match(source, /data-testid="mode-skeleton"/);
});
