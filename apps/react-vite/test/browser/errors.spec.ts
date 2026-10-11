import { expect, test } from '../../../../tests/support/test';

for (const [route, endpoint, kind] of [
  ['/showcases/motor-oils', '**/api/v1/showcases/motor-oils?*', 'showcase'],
  [
    '/products/synthetic-oil-5w30',
    '**/api/v1/products/synthetic-oil-5w30/recommendations?*',
    'product',
  ],
] as const) {
  test(`${kind} API failure never produces a ready page or a retry`, async ({ page }) => {
    let calls = 0;
    await page.route(endpoint, (route) => {
      calls++;
      return route.fulfill({
        status: 200,
        headers: { 'content-type': 'application/json', 'x-dataset-version': '1.0.1' },
        body: '{',
      });
    });
    await page.goto(route);
    await expect(page.getByTestId(`${kind}-error`)).toContainText('Ошибка 502');
    await expect(page.getByTestId(`${kind}-ready`)).toHaveCount(0);
    await expect(page.getByTestId(`${kind}-loading`)).toHaveCount(0);
    expect(calls).toBe(1);
  });
}

test('catalogs rejects a different dataset version without displaying cards', async ({ page }) => {
  await page.route('**/api/v1/catalogs', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'x-dataset-version': 'wrong' },
    });
  });
  await page.goto('/catalogs');
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить каталоги');
  await expect(page.locator('.catalog-card')).toHaveCount(0);
});

test('catalogs handles malformed JSON without an uncaught browser error', async ({ page }) => {
  await page.route('**/api/v1/catalogs', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'content-type': 'application/json', 'x-dataset-version': '1.0.1' },
      body: '{',
    }),
  );
  await page.goto('/catalogs');
  await expect(page.getByRole('alert')).toContainText('Не удалось загрузить каталоги');
  await expect(page.locator('.catalog-card')).toHaveCount(0);
});
