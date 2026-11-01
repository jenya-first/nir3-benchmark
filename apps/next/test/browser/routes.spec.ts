import { islandRoute, routes, selectors, waitForMode, waitForPurchase } from '@nir3/test-kit';
import { expect, test } from '../../../../tests/support/test';

// Console errors include hydration mismatches between server HTML and the client tree.
for (const route of [
  routes.home,
  routes.catalogs,
  routes.showcase,
  routes.product,
  '/benchmark/rendering/ssg',
  '/benchmark/rendering/ssr',
  '/benchmark/rendering/csr',
  islandRoute('24-heavy'),
]) {
  test(`${route} renders and hydrates without browser errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
    if (route === routes.product) await waitForPurchase(page);
    if (route.startsWith('/benchmark/rendering/')) await waitForMode(page);
    if (route.startsWith('/benchmark/islands/'))
      await expect(page.locator(selectors.readyIslands)).toHaveCount(24);
    expect(errors).toEqual([]);
  });
}

test('unknown product has deterministic 404 UI', async ({ page }) => {
  const response = await page.goto('/products/not-a-real-product');
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('product-error')).toBeVisible();
});

test('unknown showcase has deterministic 404 UI', async ({ page }) => {
  const response = await page.goto('/showcases/not-a-real-showcase');
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('showcase-error')).toBeVisible();
});

test('shared oil-filter navigation points to a reachable showcase', async ({ page }) => {
  await page.goto('/');
  const destination = page.getByRole('link', { name: 'Масляные фильтры' }).first();
  await expect(destination).toHaveAttribute('href', '/showcases/oil-filters');
  await destination.click();
  await expect(page).toHaveURL(/\/showcases\/oil-filters$/);
  await expect(page.locator('main h1')).toBeVisible();
});

test('client navigation from showcase to product and back restores server content', async ({
  page,
}) => {
  await page.goto(routes.showcase);
  const product = page.locator('[data-testid="product-card"] .product-card__title a').first();
  const href = await product.getAttribute('href');
  await product.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await waitForPurchase(page);
  await page.goBack();
  await expect(page.getByTestId('product-card')).toHaveCount(24);
});

test('static routes are prerendered and request-time routes are not cached', async ({
  request,
}, testInfo) => {
  testInfo.annotations.push({ type: 'network-scope', description: 'http-only' });
  for (const route of [
    routes.home,
    routes.catalogs,
    '/benchmark/rendering/ssg',
    '/benchmark/rendering/csr',
  ]) {
    const response = await request.get(route);
    expect(response.headers()['x-nextjs-prerender'], route).toBeTruthy();
  }
  for (const route of [
    routes.showcase,
    routes.product,
    '/benchmark/rendering/ssr',
    islandRoute('6-none'),
  ]) {
    const response = await request.get(route);
    expect(response.headers()['x-nextjs-prerender'], route).toBeUndefined();
    expect(response.headers()['cache-control'], route).toContain('no-store');
  }
});
