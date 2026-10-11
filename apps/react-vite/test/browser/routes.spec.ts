import { expect, test } from '../../../../tests/support/test';
import { routes } from '@nir3/test-kit';

test('production deep links return a CSR shell without business HTML', async ({
  request,
}, testInfo) => {
  testInfo.annotations.push({ type: 'network-scope', description: 'http-only' });
  for (const route of [
    routes.home,
    routes.catalogs,
    '/catalogs/motornye-masla',
    routes.showcase,
    routes.product,
    '/benchmark/rendering/csr',
  ]) {
    const response = await request.get(route);
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('public, max-age=0');
    const html = await response.text();
    expect(html).toMatch(/<div id="root"><\/div>/);
    expect(html).toContain('type="module"');
    expect(html).not.toMatch(/<h1|catalog-card|legacy-header|astro-island|__INITIAL/);
  }
});

test('missing scripts, images and API routes never receive the SPA shell', async ({
  request,
}, testInfo) => {
  testInfo.annotations.push({ type: 'network-scope', description: 'http-only' });
  for (const route of [
    '/_frontend/missing.js',
    '/missing.css',
    '/assets/missing.webp',
    '/design/missing.svg',
    '/api/missing',
  ]) {
    const response = await request.get(route);
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain('<div id="root">');
  }
});

test('without JavaScript the shell has no business content and sends no API requests', async ({
  browser,
  baseURL,
}, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  const dataRequests: string[] = [];
  const allowedOrigin = new URL(baseURL!).origin;
  const requests: { url: string; type: string; status?: number | string }[] = [];
  const violations: string[] = [];
  page.on('request', (request) => {
    requests.push({ url: request.url(), type: request.resourceType() });
    if (new URL(request.url()).origin !== allowedOrigin)
      violations.push(`Unexpected origin: ${request.url()}`);
    if (new URL(request.url()).pathname.startsWith('/api/')) dataRequests.push(request.url());
  });
  page.on('response', (response) => {
    const item = requests.findLast((item) => item.url === response.url());
    if (item) item.status = response.status();
    if (response.status() >= 400) violations.push(`HTTP ${response.status()}: ${response.url()}`);
  });
  page.on('requestfailed', (request) => violations.push(`Failed: ${request.url()}`));
  for (const route of [
    routes.home,
    routes.catalogs,
    '/catalogs/motornye-masla',
    routes.showcase,
    routes.product,
    '/benchmark/rendering/csr',
  ]) {
    await page.goto(route);
    await expect(page.locator('#root')).toBeEmpty();
    await expect(page.locator('h1, .catalog-card, .legacy-header')).toHaveCount(0);
  }
  expect(dataRequests).toEqual([]);
  expect(violations).toEqual([]);
  await testInfo.attach('browser-network', {
    body: JSON.stringify({ allowedOrigin, requests, violations }),
    contentType: 'application/json',
  });
  await context.close();
});

test('showcase and product pages survive hard reload', async ({ page }) => {
  for (const route of [routes.showcase, routes.product, '/showcases/oil-filters']) {
    await page.goto(route);
    const ready = page.getByTestId(
      route.startsWith('/products/') ? 'product-ready' : 'showcase-ready',
    );
    await expect(ready).toBeVisible();
    await page.reload();
    await expect(ready).toBeVisible();
  }
});

test('an unsupported page renders the client 404 view', async ({ page }) => {
  await page.goto('/unknown-page');
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible();
});
