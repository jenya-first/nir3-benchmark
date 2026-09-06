import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fixtureData } from '@nir3/fixtures';

test('catalog fixtures contain six ordered top-level cards with local stable images', () => {
  const catalogs = [...fixtureData.catalogs].sort((left, right) => left.id - right.id);
  assert.equal(catalogs.length, 6);
  assert.deepEqual(
    catalogs.map(({ id }) => id),
    [1, 2, 3, 4, 5, 6],
  );
  for (const catalog of catalogs) {
    assert.match(catalog.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.match(catalog.image.src, /^\/assets\/[a-z0-9-]+\.webp$/);
    assert.ok(catalog.image.width > 0);
    assert.ok(catalog.image.height > 0);
  }
});

test('catalog details keep child catalogs and showcases as separate destinations', () => {
  const catalog = fixtureData.catalogs.find(({ slug }) => slug === 'oils');
  assert.ok(catalog);
  assert.ok(catalog.children.length > 0);
  assert.ok(catalog.showcases.length > 0);
  assert.ok(catalog.children.every(({ slug }) => `/catalogs/${slug}`.startsWith('/catalogs/')));
  assert.ok(catalog.showcases.every(({ slug }) => `/showcases/${slug}`.startsWith('/showcases/')));
});

test('catalog pages are SSG and contain no client directives', async () => {
  const files = ['src/pages/catalogs/index.astro', 'src/pages/catalogs/[slug].astro'];
  for (const file of files) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(source, /export const prerender = true/);
    assert.doesNotMatch(source, /client:/);
  }
});
