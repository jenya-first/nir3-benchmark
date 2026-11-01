import type { Page, Request } from '@playwright/test';
import { waitForImages } from '@nir3/test-kit';
import { expect, test } from './test.js';

export interface MeasurementCase {
  name: string;
  route: string;
  initialBrowserDataRequests: number;
  ready: (page: Page) => Promise<void>;
}

// Cold full navigations with the expected initial browser API count of each implementation.
export function defineMeasurementTests(
  cases: MeasurementCase[],
  options: { unexpectedRequest?: (request: Request) => boolean } = {},
) {
  for (const { name, route, initialBrowserDataRequests, ready } of cases) {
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
      const unexpected: string[] = [];
      page.on('request', (r) => {
        if (new URL(r.url()).pathname.startsWith('/api/')) calls.push(new URL(r.url()).pathname);
        if (options.unexpectedRequest?.(r)) unexpected.push(r.url());
      });
      await page.goto(route, { waitUntil: 'networkidle' });
      await ready(page);
      expect(calls).toHaveLength(initialBrowserDataRequests);
      await waitForImages(page);
      expect(unexpected, 'background requests during the initial load').toEqual([]);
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
}
