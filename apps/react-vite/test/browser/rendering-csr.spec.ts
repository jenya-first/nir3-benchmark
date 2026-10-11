import { readFile } from 'node:fs/promises';
import { expect, test } from '../../../../tests/support/test';
import {
  applyModeAction,
  assertShowcase,
  businessDom,
  modeActions,
  waitForMode,
} from '@nir3/test-kit';

test('B CSR normalizes initial query, uses one request and matches Astro business DOM/actions', async ({
  page,
  request,
}, testInfo) => {
  let count = 0;
  page.on('request', (r) => {
    if (new URL(r.url()).pathname === '/api/v1/showcases/motor-oils') count++;
  });
  await page.route('**/api/v1/showcases/motor-oils?*', async (route) => {
    if (count === 1) await new Promise((resolve) => setTimeout(resolve, 350));
    await route.continue();
  });
  await page.goto('/benchmark/rendering/csr?page=2&quality=premium&sort=price-desc');
  await expect(page.getByTestId('mode-skeleton')).toBeVisible();
  await expect(page.getByTestId('mode-skeleton').locator('.mode-skeleton__grid span')).toHaveCount(
    24,
  );
  await waitForMode(page);
  await expect(page).toHaveURL(/\/benchmark\/rendering\/csr$/);
  await expect(page.getByTestId('mode-product-card')).toHaveCount(24);
  expect(count).toBe(1);
  const snapshots: unknown[] = [];
  const capture = async () => {
    await assertShowcase(
      page,
      await (await request.get('/api/v1/showcases/motor-oils' + new URL(page.url()).search)).json(),
      true,
    );
    snapshots.push(await businessDom(page));
  };
  await capture();
  for (const action of modeActions) {
    await applyModeAction(page, action);
    await capture();
  }
  if (process.env.BENCHMARK_REFERENCE_DOM) {
    const reference = JSON.parse(await readFile(process.env.BENCHMARK_REFERENCE_DOM, 'utf8'));
    expect(snapshots).toEqual(reference.snapshots.csr);
  } else
    testInfo.annotations.push({
      type: 'reference-comparison',
      description: 'not run; use the common acceptance runner for Astro DOM equality',
    });
  await testInfo.attach('business-dom-parity', {
    body: JSON.stringify({
      initialBrowserRequests: { 'react-vite-csr': 1 },
      actions: modeActions,
      snapshots: { csr: snapshots },
      astroReferenceCompared: Boolean(process.env.BENCHMARK_REFERENCE_DOM),
    }),
    contentType: 'application/json',
  });
});

test('B wrong dataset is an error and never ready', async ({ page }) => {
  await page.route('**/api/v1/showcases/motor-oils?*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'x-dataset-version': 'wrong' },
    });
  });
  await page.goto('/benchmark/rendering/csr');
  await expect(page.locator('.mode-error')).toBeVisible();
  await expect(page.getByTestId('mode-app')).toHaveCount(0);
});
