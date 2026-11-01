import { routes, waitForMode, waitForPurchase } from '@nir3/test-kit';
import { defineMeasurementTests } from '../../../../tests/support/measurements';
import { expect } from '../../../../tests/support/test';

defineMeasurementTests([
  {
    name: 'home',
    route: routes.home,
    initialBrowserDataRequests: 0,
    ready: (page) => expect(page.locator('#home-title')).toBeVisible(),
  },
  {
    name: 'catalogs',
    route: routes.catalogs,
    initialBrowserDataRequests: 1,
    ready: (page) => expect(page.locator('.catalog-card')).toHaveCount(6),
  },
  {
    name: 'showcase',
    route: routes.showcase,
    initialBrowserDataRequests: 1,
    ready: (page) => expect(page.getByTestId('showcase-ready')).toBeVisible(),
  },
  {
    name: 'product',
    route: routes.product,
    initialBrowserDataRequests: 2,
    ready: waitForPurchase,
  },
  {
    name: 'csr',
    route: '/benchmark/rendering/csr',
    initialBrowserDataRequests: 1,
    ready: waitForMode,
  },
]);
