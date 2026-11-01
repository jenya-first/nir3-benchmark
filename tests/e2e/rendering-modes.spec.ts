import { readFile } from 'node:fs/promises';
import { expect, test } from '../support/test.js';
import {
  applyModeAction,
  assertShowcase,
  businessDom,
  modeActions,
  waitForMode,
} from '@nir3/test-kit';

test('B modes normalize initial queries and share business DOM, actions and history', async ({
  page,
  request,
}, testInfo) => {
  const snapshots: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const mode of ['ssg', 'ssr', 'csr']) {
    let count = 0;
    const onRequest = (request: import('@playwright/test').Request) => {
      if (new URL(request.url()).pathname === '/api/v1/showcases/motor-oils') count++;
    };
    page.on('request', onRequest);
    await page.goto(`/benchmark/rendering/${mode}?page=2&quality=premium&sort=price-desc`);
    await waitForMode(page);
    await expect(page).toHaveURL(new RegExp(`/benchmark/rendering/${mode}$`));
    counts[mode] = count;
    expect(count).toBe(mode === 'csr' ? 1 : 0);
    snapshots[mode] = [];
    const capture = async () => {
      const query = new URL(page.url()).search;
      await assertShowcase(
        page,
        await (await request.get(`/api/v1/showcases/motor-oils${query}`)).json(),
        true,
      );
      snapshots[mode]!.push(await businessDom(page));
    };
    await capture();
    for (const action of modeActions) {
      await applyModeAction(page, action);
      await capture();
    }
    page.off('request', onRequest);
  }
  expect(snapshots.ssr).toEqual(snapshots.ssg);
  expect(snapshots.csr).toEqual(snapshots.ssg);
  // Other frameworks are compared with the accepted Astro B evidence supplied by the runner.
  const referenceFile = process.env.BENCHMARK_REFERENCE_DOM;
  if (referenceFile) {
    const reference = JSON.parse(await readFile(referenceFile, 'utf8'));
    for (const mode of ['ssg', 'ssr', 'csr'])
      expect(snapshots[mode]).toEqual(reference.snapshots[mode]);
  }
  await testInfo.attach('business-dom-parity', {
    body: JSON.stringify(
      {
        initialBrowserRequests: counts,
        actions: modeActions,
        snapshots,
        ...(referenceFile ? { astroReferenceCompared: true } : {}),
      },
      null,
      2,
    ),
    contentType: 'application/json',
  });
});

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

test('B rejects a response with the wrong dataset version', async ({ page }) => {
  await page.route('**/api/v1/showcases/motor-oils?*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'x-dataset-version': '9.0.0' },
    });
  });
  await page.goto('/benchmark/rendering/csr');
  await expect(page.locator('.mode-error')).toBeVisible();
  await expect(page.getByTestId('mode-product-card')).toHaveCount(0);
});

test('B keeps the latest result when filters change while a request is pending', async ({
  page,
}) => {
  await page.goto('/benchmark/rendering/ssg');
  await waitForMode(page);
  await expect(page.getByTestId('mode-product-card')).toHaveCount(24);
  const originalFirstId = await page
    .getByTestId('mode-product-card')
    .first()
    .getAttribute('data-product-id');
  let releaseFirstRequest: () => void = () => {};
  const firstRequestHeld = new Promise<void>((resolve) => {
    releaseFirstRequest = resolve;
  });
  let firstRequestSeen: () => void = () => {};
  const firstRequestStarted = new Promise<void>((resolve) => {
    firstRequestSeen = resolve;
  });
  let firstRequestFinished: () => void = () => {};
  const firstRequestDone = new Promise<void>((resolve) => {
    firstRequestFinished = resolve;
  });
  await page.route('**/api/v1/showcases/motor-oils?*', async (route) => {
    const isFirst = new URL(route.request().url()).searchParams.get('sort') === 'price-desc';
    if (isFirst) {
      firstRequestSeen();
      await firstRequestHeld;
    }
    await route.continue().catch(() => {});
    if (isFirst) firstRequestFinished();
  });

  const sort = page.getByRole('combobox', { name: 'Сортировка' });
  await sort.selectOption('price-desc');
  await page.getByRole('button', { name: 'Применить' }).click();
  await firstRequestStarted;
  await sort.selectOption('price-asc');
  const latestResponse = page.waitForResponse(
    (response) =>
      response.url().includes('/api/v1/showcases/') &&
      new URL(response.url()).searchParams.get('sort') === 'price-asc',
  );
  await page.getByRole('button', { name: 'Применить' }).click();
  await latestResponse;
  await expect(page.getByTestId('mode-product-card').first()).toHaveAttribute(
    'data-product-id',
    originalFirstId ?? '',
  );
  releaseFirstRequest();
  await firstRequestDone;
  await expect(page.getByTestId('mode-product-card').first()).toHaveAttribute(
    'data-product-id',
    originalFirstId ?? '',
  );
});
