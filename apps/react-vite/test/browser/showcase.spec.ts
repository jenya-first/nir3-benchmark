import { test, expect } from '../../../../tests/support/test';
import { assertShowcase, routes, selectors } from '@nir3/test-kit';

test('URL filters, ordered ids, sort, pagination, history, reload and empty results match API', async ({
  page,
  request,
}) => {
  const expected = async (query: string) =>
    (await request.get(`/api/v1/showcases/motor-oils${query}`)).json();
  const verify = async (query: string) => {
    await expect(page.getByTestId('showcase-ready')).toBeVisible();
    await assertShowcase(page, await expected(query));
  };
  const initial: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) initial.push(r.url());
  });
  await page.goto(routes.showcase);
  await verify('');
  await expect(page.locator(selectors.cards)).toHaveCount(24);
  expect(initial).toHaveLength(1);
  expect(new URL(initial[0]).searchParams.get('pageSize')).toBe('24');
  await page.locator('.showcase-pagination a[rel="next"]').click();
  await expect(page).toHaveURL(/page=2/);
  await verify('?page=2');
  await page.locator('input[name="quality"][value="premium"]').check();
  await expect(page).toHaveURL(/page=1.*quality=premium/);
  await verify('?quality=premium');
  await page.locator('select[name="sort"]').selectOption('price-desc');
  await expect(page).toHaveURL(/sort=price-desc/);
  await verify('?quality=premium&sort=price-desc');
  await page.goBack();
  await verify('?quality=premium');
  await expect(page.locator('select[name="sort"]')).toHaveValue('price-asc');
  await page.goForward();
  await verify('?quality=premium&sort=price-desc');
  await page.reload();
  await verify('?quality=premium&sort=price-desc');
  await page.goto(`${routes.showcase}?quality=premium&pageSize=5&sort=price-desc`);
  await verify('?quality=premium&pageSize=5&sort=price-desc');
  await page.locator('.showcase-pagination a[rel="next"]').click();
  await expect(page).toHaveURL(/page=2/);
  await verify('?quality=premium&pageSize=5&sort=price-desc&page=2');
  await page.locator('input[name="priceMin"]').fill('99999900');
  await page.locator(selectors.apply).click();
  await expect(page).toHaveURL(/page=1/);
  await verify('?quality=premium&pageSize=5&sort=price-desc&priceMin=99999900');
  await expect(page.getByTestId('showcase-empty')).toBeVisible();
  await page.getByTestId('showcase-empty').getByRole('link').click();
  await verify('');
});

test('a superseded request cannot overwrite the current URL state', async ({ page, request }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/showcases/motor-oils?*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('quality') === 'premium') await gate;
    await route.continue().catch(() => {});
  });
  await page.goto(routes.showcase);
  await expect(page.getByTestId('showcase-ready')).toBeVisible();
  // check() verifies a checkbox after clicking; this URL transition unmounts it
  // until the deliberately held response arrives. Trigger the native click once.
  await page
    .locator('input[name="quality"][value="premium"]')
    .evaluate((input) => (input as HTMLInputElement).click());
  await expect(page.getByTestId('showcase-loading')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('showcase-ready')).toBeVisible();
  release();
  await assertShowcase(page, await (await request.get('/api/v1/showcases/motor-oils')).json());
  await expect(page.locator('input[name="quality"][value="premium"]')).not.toBeChecked();
});

test('invalid query is an error without an API request or ready content', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) requests.push(r.url());
  });
  await page.goto(`${routes.showcase}?sort=invalid`);
  await expect(page.getByTestId('showcase-error')).toContainText('Ошибка 400');
  await expect(page.getByTestId('showcase-ready')).toHaveCount(0);
  expect(requests).toEqual([]);
});
