import { test, expect } from '../support/test.js';
import { islandRoute, routes, selectors } from '@nir3/test-kit';

test.use({ javaScriptEnabled: false });
for (const [name, route] of Object.entries(routes).filter(
  ([name]) => name !== 'auxiliaryProduct',
)) {
  test(`A ${name} shows main content without JavaScript`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1')).toBeVisible();
    if (name === 'showcase') await expect(page.locator(selectors.cards)).toHaveCount(24);
    if (name === 'catalogs') await expect(page.locator('.catalog-card').first()).toBeVisible();
    if (name === 'product') {
      await expect(page.getByTestId('gallery-active-image')).toBeVisible();
      await expect(page.getByTestId('variant-price')).toBeVisible();
      await expect(page.locator('.product-attributes')).toBeVisible();
    }
  });
}
for (const mode of ['ssg', 'ssr', 'csr']) {
  test(`B ${mode} has the contracted no-JS content`, async ({ page }) => {
    await page.goto(`/benchmark/rendering/${mode}`);
    if (mode === 'csr') {
      await expect(page.getByTestId('mode-skeleton')).toBeVisible();
      await expect(page.locator(selectors.modeCards)).toHaveCount(0);
    } else {
      await expect(page.locator(selectors.modeCards)).toHaveCount(24);
      await expect(page.locator(selectors.modeCards).first()).toBeVisible();
      await expect(page.locator('main h1')).toBeVisible();
    }
  });
}

test('Islands show every card without JavaScript and keep their zones inactive', async ({
  page,
}) => {
  const response = await page.goto(islandRoute('24-light'));
  expect(response?.status()).toBe(200);
  await expect(page.locator(selectors.islandCards)).toHaveCount(24);
  await expect(page.getByTestId('island-action').first()).toBeDisabled();
  await expect(page.locator(selectors.readyIslands)).toHaveCount(0);
});
