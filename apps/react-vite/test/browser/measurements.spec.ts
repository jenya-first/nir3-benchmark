import { expect, test } from '../../../../tests/support/test';
import { routes, waitForImages, waitForMode, waitForPurchase } from '@nir3/test-kit';

for (const [name, route, expected] of [
  ['home', routes.home, 0],
  ['catalogs', routes.catalogs, 1],
  ['showcase', routes.showcase, 1],
  ['product', routes.product, 2],
  ['csr', '/benchmark/rendering/csr', 1],
] as const) {
  test(`${name} cold navigation records resource sizes and initial browser API counts`, async ({
    page,
  }, testInfo) => {
    const session = await page.context().newCDPSession(page);
    const browserVersion = page.context().browser()!.version();
    expect(browserVersion).toBe('140.0.7339.186');
    await testInfo.attach('browser-environment', {
      body: JSON.stringify({
        browserVersion,
        platform: process.platform,
        node: process.version,
        viewport: page.viewportSize(),
        userAgent: await page.evaluate(() => navigator.userAgent),
      }),
      contentType: 'application/json',
    });
    await session.send('Network.clearBrowserCache');
    const calls: string[] = [];
    page.on('request', (r) => {
      if (new URL(r.url()).pathname.startsWith('/api/')) calls.push(new URL(r.url()).pathname);
    });
    await page.goto(route, { waitUntil: 'networkidle' });
    if (name === 'product') await waitForPurchase(page);
    else if (name === 'csr') await waitForMode(page);
    else if (name === 'showcase') await expect(page.getByTestId('showcase-ready')).toBeVisible();
    else if (name === 'catalogs') await expect(page.locator('.catalog-card')).toHaveCount(6);
    else await expect(page.locator('#home-title')).toBeVisible();
    expect(calls).toHaveLength(expected);
    await waitForImages(page);
    const resources = await page.evaluate(() =>
      [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ].map((entry) => {
        const timing = entry as PerformanceResourceTiming;
        return {
          url: timing.name,
          initiatorType: timing.initiatorType,
          transferSize: timing.transferSize,
          encodedBodySize: timing.encodedBodySize,
          decodedBodySize: timing.decodedBodySize,
          durationMs: timing.duration,
        };
      }),
    );
    const totals = resources.reduce(
      (sum, r) => ({
        transferSize: sum.transferSize + r.transferSize,
        encodedBodySize: sum.encodedBodySize + r.encodedBodySize,
        decodedBodySize: sum.decodedBodySize + r.decodedBodySize,
      }),
      { transferSize: 0, encodedBodySize: 0, decodedBodySize: 0 },
    );
    await testInfo.attach('resource-sizes', {
      body: JSON.stringify({
        name,
        route,
        initialBrowserDataRequests: calls,
        cache: 'Chromium HTTP cache cleared before full navigation',
        scope:
          'Document and resources through readiness plus all visible/lazy images; Resource Timing byte fields, descriptive single run, no performance ranking',
        resources,
        totals,
      }),
      contentType: 'application/json',
    });
    await session.detach();
  });
}
