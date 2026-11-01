import { islandRoute, routes, selectors, waitForMode, waitForPurchase } from '@nir3/test-kit';
import { expect, test } from '../../../../tests/support/test';

// Vue reports hydration mismatches as console errors. The server <main> element must also
// survive hydration, and its text must match the server HTML.
for (const route of [
  routes.home,
  routes.catalogs,
  routes.showcase,
  routes.product,
  '/benchmark/rendering/ssg',
  '/benchmark/rendering/ssr',
  '/benchmark/rendering/csr',
  islandRoute('24-heavy'),
  islandRoute('24-heavy-idle'),
]) {
  test(`${route} renders and hydrates without browser errors or DOM replacement`, async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const main = document.querySelector('main');
        if (!main) return;
        (window as unknown as { __nir3ServerMain: Element }).__nir3ServerMain = main;
        observer.disconnect();
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('main')).toBeVisible();
    if (route === routes.product) await waitForPurchase(page);
    if (route.startsWith('/benchmark/rendering/')) await waitForMode(page);
    if (route.startsWith('/benchmark/islands/'))
      await expect(page.locator(selectors.readyIslands)).toHaveCount(24);
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { __nir3ServerMain: Element }).__nir3ServerMain ===
          document.querySelector('main'),
      ),
      'server <main> element kept by hydration',
    ).toBe(true);
    // The CSR page replaces its skeleton by design; SSR request-time data is identical per request.
    if (!route.endsWith('/csr')) {
      const serverHtml = await (await request.get(route)).text();
      const [server, hydrated] = await page.evaluate((html) => {
        const text = (main: Element | null) => main?.textContent?.replace(/\s+/g, ' ').trim();
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        return [text(parsed.querySelector('main')), text(document.querySelector('main'))];
      }, serverHtml);
      expect(hydrated).toBe(server);
    }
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

test('invalid showcase query has deterministic 400 UI', async ({ page }) => {
  const response = await page.goto(`${routes.showcase}?page=0`);
  expect(response?.status()).toBe(400);
  await expect(page.getByTestId('showcase-error')).toContainText('Ошибка 400');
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

test('client navigation to prerendered pages uses their build-time payload', async ({ page }) => {
  const payloads: string[] = [];
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.endsWith('/_payload.json'))
      payloads.push(`${response.status()} ${new URL(response.url()).pathname}`);
  });
  await page.goto(routes.showcase);
  await page.locator('.legacy-header__catalog-link').click();
  await expect(page.locator('.catalog-card')).toHaveCount(6);
  await page.locator('.catalog-card').first().click();
  await expect(page.locator('main h1')).toBeVisible();
  await page.locator('.catalog-page__breadcrumb a', { hasText: 'Главная' }).click();
  await expect(page.locator('#home-title')).toBeVisible();
  expect(payloads).toEqual([
    '200 /catalogs/_payload.json',
    expect.stringMatching(/^200 \/catalogs\/[a-z-]+\/_payload\.json$/),
    '200 /_payload.json',
  ]);
});

test('B history entries return to the mode page after leaving it', async ({ page }) => {
  await page.goto('/benchmark/rendering/ssg');
  await waitForMode(page);
  await page.locator('input[name="quality"][value="premium"]').check();
  await page.locator('.mode-filters button[type="submit"]').click();
  await expect(page).toHaveURL(/quality=premium/);
  await waitForMode(page);
  await page.locator(selectors.modeCards).first().locator('a').click();
  await waitForPurchase(page);
  // Entering the mode page again starts from its canonical input, as a direct entry does.
  await page.goBack();
  await waitForMode(page);
  await expect(page).toHaveURL(/\/benchmark\/rendering\/ssg$/);
  await expect(page.locator(selectors.modeCards)).toHaveCount(24);
});
