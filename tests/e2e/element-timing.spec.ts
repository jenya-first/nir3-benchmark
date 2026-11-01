import { expect, test } from '../support/test.js';
import { elementTimingIdentifiers, islandRoute, routes } from '@nir3/test-kit';
import { elementTiming } from '@nir3/benchmark-shared/element-timing';

// Every implementation marks the same business elements for browser Element Timing.
for (const route of [
  routes.home,
  routes.catalogs,
  routes.showcase,
  routes.product,
  '/benchmark/rendering/csr',
  islandRoute('6-none'),
]) {
  test(`${route} reports Element Timing for its title and main media`, async ({ page }) => {
    await page.goto(route);
    await expect
      .poll(async () => (await elementTimingIdentifiers(page)).sort())
      .toEqual([elementTiming.media, elementTiming.title]);
  });
}
