import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  CART_STORAGE_KEY,
  cartReducer,
  clampCartToStock,
  parseStoredCart,
} from '@nir3/benchmark-shared/cart';

test('cart reducer adds, clamps and removes a local cart item', () => {
  let cart = cartReducer([], { type: 'set', variantId: 'variant-a', quantity: 1, stock: 2 });
  assert.deepEqual(cart, [{ variantId: 'variant-a', quantity: 1 }]);
  cart = cartReducer(cart, { type: 'set', variantId: 'variant-a', quantity: 9, stock: 2 });
  assert.deepEqual(cart, [{ variantId: 'variant-a', quantity: 2 }]);
  cart = cartReducer(cart, { type: 'set', variantId: 'variant-a', quantity: 0, stock: 2 });
  assert.deepEqual(cart, []);
});

test('cart parser accepts only the documented persisted shape', () => {
  assert.equal(CART_STORAGE_KEY, 'nir3-cart-v1');
  assert.deepEqual(
    parseStoredCart(
      '[{"variantId":"a","quantity":2},{"variantId":"b","quantity":0},{"quantity":1}]',
    ),
    [{ variantId: 'a', quantity: 2 }],
  );
  assert.deepEqual(parseStoredCart('invalid'), []);
});

test('persisted cart bounds known variants and preserves other products', () => {
  const cart = clampCartToStock(
    [
      { variantId: 'known', quantity: 8 },
      { variantId: 'missing', quantity: 1 },
      { variantId: 'empty', quantity: 1 },
    ],
    new Map([
      ['known', 3],
      ['empty', 0],
    ]),
  );
  assert.deepEqual(cart, [
    { variantId: 'known', quantity: 3 },
    { variantId: 'missing', quantity: 1 },
  ]);
});

test('product route is SSR with two server requests and small islands only', async () => {
  const source = await readFile(
    new URL('../src/pages/products/[slug].astro', import.meta.url),
    'utf8',
  );
  assert.match(source, /export const prerender = false/);
  assert.equal(source.match(/serverApi\.getProduct/g)?.length, 1);
  assert.equal(source.match(/serverApi\.getRecommendations/g)?.length, 1);
  assert.match(source, /Promise\.all/);
  assert.doesNotMatch(source, /client:only|SWR|useEffect|fetch\(/);
  assert.equal(source.match(/client:load/g)?.length, 2);
  assert.match(source, /Характеристики/);
  assert.match(source, /Описание/);
  assert.match(source, /Покупают в комплекте/);
});

test('purchase island reads storage after mount and performs no network request', async () => {
  const source = await readFile(
    new URL('../src/components/islands/ProductPurchaseIsland.tsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /useEffect\(\(\) => \{[\s\S]*localStorage\.getItem/);
  assert.match(source, /localStorage\.getItem\(CART_STORAGE_KEY\)/);
  assert.doesNotMatch(source, /fetch\(|credentials|cookie|auth/i);
  assert.match(source, /Math\.min\(storedQuantity, variant\.stock\)/);
  assert.match(source, /nir3:variant-image/);
});

test('gallery has thumbnails, fixed dimensions and keyboard controls without Swiper', async () => {
  const source = await readFile(
    new URL('../src/components/islands/ProductGalleryIsland.tsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /ArrowLeft/);
  assert.match(source, /ArrowRight/);
  assert.match(source, /width=\{image\.width\}/);
  assert.match(source, /data-testid="gallery-thumbnail"/);
  assert.match(source, /nir3:variant-image/);
  assert.doesNotMatch(source, /Swiper/);
});
