import { routes, waitForMode, waitForPurchase } from '@nir3/test-kit';
import { defineMeasurementTests } from '../../../../tests/support/measurements';
import { expect } from '../../../../tests/support/test';

// Server-rendered pages need no initial browser data request; links never preload route data.
defineMeasurementTests(
  [
    {
      name: 'home',
      route: routes.home,
      initialBrowserDataRequests: 0,
      ready: (page) => expect(page.locator('#home-title')).toBeVisible(),
    },
    {
      name: 'catalogs',
      route: routes.catalogs,
      initialBrowserDataRequests: 0,
      ready: (page) => expect(page.locator('.catalog-card')).toHaveCount(6),
    },
    {
      name: 'showcase',
      route: routes.showcase,
      initialBrowserDataRequests: 0,
      ready: (page) => expect(page.getByTestId('product-card')).toHaveCount(24),
    },
    {
      name: 'product',
      route: routes.product,
      initialBrowserDataRequests: 0,
      ready: waitForPurchase,
    },
    ...(['ssg', 'ssr', 'csr'] as const).map((mode) => ({
      name: mode,
      route: `/benchmark/rendering/${mode}`,
      initialBrowserDataRequests: mode === 'csr' ? 1 : 0,
      ready: waitForMode,
    })),
  ],
  {
    unexpectedRequest: (request) =>
      /\/__data\.json$|\/_app\/version\.json$/.test(new URL(request.url()).pathname),
  },
);
