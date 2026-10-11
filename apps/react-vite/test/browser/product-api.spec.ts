import { test, expect } from '../../../../tests/support/test';
import { routes, waitForPurchase } from '@nir3/test-kit';
import { formatRubles } from '@nir3/benchmark-shared/money';
import type { ProductDetail, ProductCard } from '@nir3/benchmark-shared/api/types';

test('two parallel initial requests, complete product UI and zero API calls for local interactions', async ({
  page,
}) => {
  const seen: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/products/**', async (route) => {
    seen.push(new URL(route.request().url()).pathname);
    await gate;
    await route.continue();
  });
  const productResponse = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/products/synthetic-oil-5w30',
  );
  const recommendationResponse = page.waitForResponse((r) =>
    new URL(r.url()).pathname.endsWith('/recommendations'),
  );
  await page.goto(routes.product);
  await expect(page.getByTestId('product-loading')).toBeVisible();
  await expect.poll(() => seen.length).toBe(2); // Both started while neither response was released.
  await expect(page.getByTestId('product-ready')).toHaveCount(0);
  release();
  const product = (await (await productResponse).json()) as ProductDetail;
  const recommendations = (await (await recommendationResponse).json()) as ProductCard[];
  await waitForPurchase(page);
  await expect(page.locator('.product-page__details h1')).toHaveText(product.title);
  await expect(page.locator('.product-page__description')).toHaveText(product.description);
  expect(await page.locator('.product-attributes dt').allTextContents()).toEqual([
    'Варианты',
    ...product.attributes.map((a) => a.label),
  ]);
  expect(await page.locator('.product-attributes dd').allTextContents()).toEqual([
    product.variants.map((v) => v.label).join(', '),
    ...product.attributes.map((a) =>
      a.value === 'true' ? 'Да' : a.value === 'false' ? 'Нет' : a.value,
    ),
  ]);
  await expect(page.getByTestId('recommendation-card')).toHaveCount(4);
  expect(await page.locator('.recommendation-card h3').allTextContents()).toEqual(
    recommendations.map((p) => p.title),
  );
  await page.getByTestId('variant-option').nth(1).click();
  const variant = product.variants[1];
  await expect(page.getByTestId('variant-sku')).toHaveText(variant.sku);
  await expect(page.getByTestId('variant-price')).toContainText(
    formatRubles(variant.price.amountMinor),
  );
  await expect(page.getByTestId('gallery-active-image')).toHaveAttribute('src', variant.image.src);
  await page.locator('.purchase-panel__add').click();
  await page.getByRole('button', { name: 'Увеличить количество' }).click();
  await expect(page.getByTestId('cart-quantity')).toHaveText('2');
  await page.getByTestId('gallery-thumbnail').nth(1).click();
  await expect(page.getByTestId('gallery-active-image')).toHaveAttribute(
    'src',
    product.gallery[1].src,
  );
  expect(seen).toHaveLength(2);
});
