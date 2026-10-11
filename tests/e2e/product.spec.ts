import { expect, test } from '../support/test.js';
import { routes, selectors, waitForPurchase } from '@nir3/test-kit';

const interactiveProduct = routes.auxiliaryProduct;

test.beforeEach(async ({ page }) => {
  await page.goto(interactiveProduct);
  // CSR must finish its initial requests before this fixture reloads the page.
  await waitForPurchase(page);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await waitForPurchase(page);
});

test('two product positions survive navigation, clamp independently and remove independently', async ({
  page,
}) => {
  await page.goto(routes.product);
  await waitForPurchase(page);
  await page.locator(selectors.variants).nth(1).click();
  await page.locator(`${selectors.purchase} .purchase-panel__add`).click();
  await page.locator(`${selectors.purchase} .purchase-panel__counter button`).last().click();
  await expect(page.locator(selectors.quantity)).toHaveText('2');
  const firstCart = await page.evaluate(() => JSON.parse(localStorage.getItem('nir3-cart-v1')!));
  await page.goto(routes.auxiliaryProduct);
  await waitForPurchase(page);
  await page.locator(`${selectors.purchase} .purchase-panel__add`).click();
  const twoItems = await page.evaluate(() => JSON.parse(localStorage.getItem('nir3-cart-v1')!));
  expect(twoItems).toHaveLength(2);
  expect(twoItems).toContainEqual(firstCart[0]);
  await page.goto(routes.product);
  await waitForPurchase(page);
  await page.locator(selectors.variants).nth(1).click();
  await expect(page.locator(selectors.quantity)).toHaveText('2');
  await expect(
    page.locator(`${selectors.purchase} .purchase-panel__counter button`).last(),
  ).toBeDisabled();
  await page.locator(`${selectors.purchase} .purchase-panel__counter button`).first().click();
  await page.locator(`${selectors.purchase} .purchase-panel__counter button`).first().click();
  await expect(page.locator(`${selectors.purchase} .purchase-panel__add`)).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('nir3-cart-v1')!)))
    .toEqual([twoItems[1]]);
  await page.goto(routes.auxiliaryProduct);
  await waitForPurchase(page);
  await expect(page.locator(selectors.quantity)).toHaveText('1');
});

test('malformed stored cart is replaced with a usable empty cart', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('nir3-cart-v1', '{broken'));
  await page.reload();
  await waitForPurchase(page);
  await expect(page.locator(`${selectors.purchase} .purchase-panel__add`)).toBeEnabled();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('nir3-cart-v1'))).toBe('[]');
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

test('canonical product second variant reaches quantity two and persists after reload', async ({
  page,
}) => {
  await page.goto('/products/synthetic-oil-5w30', { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('variant-option').nth(1).click();
  const panel = page.getByTestId('purchase-island');
  await panel.locator('.purchase-panel__add').click();
  await panel.locator('.purchase-panel__counter button').last().click();
  await expect(page.getByTestId('cart-quantity')).toHaveText('2');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('variant-option').nth(1).click();
  await expect(page.getByTestId('cart-quantity')).toHaveText('2');
});
