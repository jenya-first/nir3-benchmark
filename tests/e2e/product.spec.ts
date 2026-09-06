import { expect, test } from '@playwright/test';

const interactiveProduct = '/products/mag-endurance-plus-5w30-api-ck-4-acea-e6-e9-5';

test.beforeEach(async ({ page }) => {
  await page.goto(interactiveProduct);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
});

test('variant updates price, SKU, stock and gallery image', async ({ page }) => {
  const price = page.getByTestId('variant-price');
  const sku = page.getByTestId('variant-sku');
  const stock = page.getByTestId('variant-stock');
  await page.evaluate(() => {
    window.addEventListener('nir3:variant-image', ((event: CustomEvent) => {
      window.__NIR3_VARIANT_IMAGE__ = event.detail.src;
    }) as EventListener);
  });
  const before = await Promise.all([price.textContent(), sku.textContent(), stock.textContent()]);

  await page.getByTestId('variant-option').nth(1).click();

  await expect(price).not.toHaveText(before[0] ?? '');
  await expect(sku).not.toHaveText(before[1] ?? '');
  await expect(stock).not.toHaveText(before[2] ?? '');
  await expect.poll(() => page.evaluate(() => window.__NIR3_VARIANT_IMAGE__)).toBeTruthy();
});

test('local cart respects stock and quantity zero removes the item', async ({ page }) => {
  const panel = page.getByTestId('purchase-island');
  await panel.locator('.purchase-panel__add').click();
  await expect(page.getByTestId('cart-quantity')).toHaveText('1');

  const stockText = (await page.getByTestId('variant-stock').textContent()) ?? '';
  const stock = Number(stockText.match(/\d+/)?.[0]);
  expect(stock).toBeGreaterThan(0);

  const increase = panel.locator('.purchase-panel__counter button').last();
  for (let quantity = 1; quantity < stock; quantity += 1) await increase.click();
  await expect(page.getByTestId('cart-quantity')).toHaveText(String(stock));
  await expect(increase).toBeDisabled();

  const decrease = panel.locator('.purchase-panel__counter button').first();
  for (let quantity = stock; quantity > 0; quantity -= 1) await decrease.click();
  await expect(panel.locator('.purchase-panel__add')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('nir3-cart-v1') ?? '[]')))
    .toEqual([]);
});

test('gallery supports thumbnails and keyboard navigation', async ({ page }) => {
  await page.goto('/products/synthetic-oil-5w30', { waitUntil: 'networkidle' });
  const gallery = page.getByTestId('gallery-island');
  const image = page.getByTestId('gallery-active-image');
  const initialSource = await image.getAttribute('src');

  await page.getByTestId('gallery-thumbnail').nth(1).click();
  await expect(image).not.toHaveAttribute('src', initialSource ?? '');

  await gallery.focus();
  await gallery.press('Home');
  await expect(image).toHaveAttribute('src', initialSource ?? '');
});
