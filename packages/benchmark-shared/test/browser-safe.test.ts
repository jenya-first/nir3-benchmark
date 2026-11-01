import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiClient } from '../src/api/client.js';
import { parseShowcaseQuery } from '../src/api/query.js';
import { cartReducer } from '../src/cart.js';
import { formatRubles } from '../src/money.js';
import { homeContent } from '../src/home.js';
import {
  findIslandVariant,
  islandVariants,
  parseStoredFavorites,
  runWorkUnits,
  toggleFavorite,
} from '../src/islands.js';

test('neutral modules work without Astro runtime or fixture imports', () => {
  assert.equal(typeof createApiClient, 'function');
  assert.equal(parseShowcaseQuery(new URLSearchParams()).pageSize, 24);
  assert.deepEqual(cartReducer([], { type: 'set', variantId: 'a', quantity: 1, stock: 2 }), [
    { variantId: 'a', quantity: 1 },
  ]);
  assert.ok(formatRubles(100));
  assert.equal(homeContent.hero.primaryLink.href, '/showcases/motor-oils');
});

test('island variants, controlled work and favorites are deterministic', () => {
  assert.equal(islandVariants.length, 24);
  assert.deepEqual(findIslandVariant('24-heavy'), {
    slug: '24-heavy',
    count: 24,
    load: 'heavy',
    workUnits: 10_000,
    hydration: 'eager',
  });
  assert.equal(findIslandVariant('5-light'), undefined);
  // Lazy hydration variants exist only for implementations that declare support for them.
  assert.equal(findIslandVariant('6-light-idle'), undefined);
  assert.equal(findIslandVariant('6-light-idle', ['eager', 'idle'])?.hydration, 'idle');
  assert.equal(runWorkUnits(2), runWorkUnits(2));
  assert.notEqual(runWorkUnits(1), runWorkUnits(2));
  assert.deepEqual(toggleFavorite(toggleFavorite([], 7), 3), [3, 7]);
  assert.deepEqual(toggleFavorite([3, 7], 3), [7]);
  assert.deepEqual(parseStoredFavorites('{broken'), []);
  assert.deepEqual(parseStoredFavorites('[1,"x",2.5,4]'), [1, 4]);
});

test('the API client sends the delay override only when it is set', async () => {
  const urls: string[] = [];
  const fetchImpl = (async (url: URL) => {
    urls.push(String(url));
    return new Response('[]', { headers: { 'x-dataset-version': '1.0.1' } });
  }) as unknown as typeof fetch;
  const options = {
    origin: 'http://api.local/api',
    expectedDatasetVersion: '1.0.1',
    timeoutMs: 1000,
    fetchImpl,
  };
  await createApiClient(options).getCatalogs();
  await createApiClient({ ...options, delayMs: 0 }).getShowcase('motor-oils', { pageSize: 6 });
  assert.deepEqual(urls, [
    'http://api.local/api/v1/catalogs',
    'http://api.local/api/v1/showcases/motor-oils?pageSize=6&delay=0',
  ]);
});
