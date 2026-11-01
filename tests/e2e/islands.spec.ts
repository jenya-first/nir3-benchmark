import { expect, test } from '../support/test.js';
import { islandRoute, selectors } from '@nir3/test-kit';

for (const variant of ['1-none', '24-light', '48-heavy']) {
  test(`islands ${variant} renders every zone and makes each one interactive`, async ({ page }) => {
    const count = Number(variant.split('-')[0]);
    const response = await page.goto(islandRoute(variant));
    expect(response?.status()).toBe(200);
    await expect(page.locator(selectors.islandCards)).toHaveCount(count);
    await expect(page.locator(selectors.readyIslands)).toHaveCount(count);
    await expect
      .poll(() => page.evaluate(() => performance.getEntriesByName('nir3:island-ready').length))
      .toBe(count);
  });
}

test('islands show the measured showcase without the configured API delay', async ({
  page,
  request,
}) => {
  const expected = await (
    await request.get('/api/v1/showcases/motor-oils?pageSize=24&sort=price-asc&delay=0')
  ).json();
  expect(
    (
      await request.get('/api/v1/showcases/motor-oils?pageSize=24&sort=price-asc&delay=0')
    ).headers()['server-timing'],
  ).toMatch(/^fixed-delay;dur=0,/);
  await page.goto(islandRoute('24-none'));
  await expect(page.locator(selectors.readyIslands)).toHaveCount(24);
  const ids = await page
    .locator(selectors.islandCards)
    .evaluateAll((cards) => cards.map((card) => Number(card.getAttribute('data-product-id'))));
  expect(ids).toEqual(expected.products.items.map((item: { id: number }) => item.id));
});

test('island favorites are independent and persist after reload', async ({ page }) => {
  await page.goto(islandRoute('6-light'));
  await expect(page.locator(selectors.readyIslands)).toHaveCount(6);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator(selectors.readyIslands)).toHaveCount(6);
  const actions = page.locator(selectors.readyIslands);
  await actions.nth(0).click();
  await actions.nth(2).click();
  await expect(actions.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(actions.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.locator(selectors.readyIslands)).toHaveCount(6);
  await expect(actions.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(actions.nth(2)).toHaveAttribute('aria-pressed', 'true');
  await actions.nth(0).click();
  await expect(actions.nth(0)).toHaveAttribute('aria-pressed', 'false');
  const ids = await page
    .locator(selectors.islandCards)
    .evaluateAll((cards) => cards.map((card) => Number(card.getAttribute('data-product-id'))));
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('nir3-favorites-v1') ?? '[]')))
    .toEqual([ids[2]]);
});
