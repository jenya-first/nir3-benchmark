import { expect, test } from '@playwright/test';

for (const mode of ['ssg', 'ssr'] as const) {
  test(`${mode.toUpperCase()} hydrates without an initial API refetch`, async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/showcases/')) apiRequests.push(request.url());
    });

    await page.goto(`/benchmark/rendering/${mode}`, { waitUntil: 'networkidle' });
    await expect(page.getByTestId('mode-product-card')).toHaveCount(24);
    expect(apiRequests).toEqual([]);
  });
}

test('CSR renders a shell and performs one initial browser fetch', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/showcases/')) apiRequests.push(request.url());
  });

  await page.goto('/benchmark/rendering/csr');
  await expect(page.getByTestId('mode-product-card')).toHaveCount(24);
  expect(apiRequests).toHaveLength(1);
});
