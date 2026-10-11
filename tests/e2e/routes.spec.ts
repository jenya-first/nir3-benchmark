import { expect, test } from '../support/test.js';

const canonicalRoutes = ['/', '/catalogs', '/showcases/motor-oils', '/products/synthetic-oil-5w30'];

for (const route of canonicalRoutes) {
  test(`${route} renders without browser errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('unknown product has deterministic 404 UI', async ({ page }) => {
  const response = await page.goto('/products/not-a-real-product');
  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('product-error')).toBeVisible();
});

test('shared oil-filter navigation points to a reachable showcase', async ({ page }) => {
  await page.goto('/');
  const destination = page.getByRole('link', { name: 'Масляные фильтры' }).first();
  await expect(destination).toHaveAttribute('href', '/showcases/oil-filters');
  const response = await page.request.get((await destination.getAttribute('href')) as string);
  expect(response.status()).toBe(200);
});

test('static routes ship no application JavaScript', async ({ request }, testInfo) => {
  testInfo.annotations.push({ type: 'network-scope', description: 'http-only' });
  for (const route of ['/', '/catalogs']) {
    const response = await request.get(route);
    const html = await response.text();
    expect(html).not.toContain('<astro-island');
    expect(html).not.toMatch(/<script(?:\s|>)/);
  }
});
