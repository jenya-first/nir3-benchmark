import assert from 'node:assert/strict';
import test from 'node:test';
import { createApiClient } from '../src/api/client.js';
import { parseShowcaseQuery } from '../src/api/query.js';
import { cartReducer } from '../src/cart.js';
import { formatRubles } from '../src/money.js';
import { homeContent } from '../src/home.js';

test('neutral modules work without Astro runtime or fixture imports', () => {
  assert.equal(typeof createApiClient, 'function');
  assert.equal(parseShowcaseQuery(new URLSearchParams()).pageSize, 24);
  assert.deepEqual(cartReducer([], { type: 'set', variantId: 'a', quantity: 1, stock: 2 }), [
    { variantId: 'a', quantity: 1 },
  ]);
  assert.ok(formatRubles(100));
  assert.equal(homeContent.hero.primaryLink.href, '/showcases/motor-oils');
});
