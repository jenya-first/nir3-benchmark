import { test, expect } from '../support/test.js';
import { assertShowcase, routes, selectors } from '@nir3/test-kit';

for (const javaScriptEnabled of [true, false]) {
  test.describe(`A GET showcase, JavaScript ${javaScriptEnabled}`, () => {
    test.use({ javaScriptEnabled });
    test('cards, sort, pagination and page reset have matching visible results', async ({
      page,
      request,
    }) => {
      const expected = async (query: string) =>
        (await request.get(`/api/v1/showcases/motor-oils${query}`)).json();
      await page.goto(routes.showcase);
      await expect(page.locator(selectors.cards)).toHaveCount(24);
      await assertShowcase(page, await expected(''));
      await page.locator('.showcase-pagination a[rel="next"]').click();
      await expect(page).toHaveURL(/page=2/);
      await assertShowcase(page, await expected('?page=2'));
      await page.locator('input[name="quality"][value="premium"]').check();
      if (!javaScriptEnabled) await page.locator(selectors.apply).click();
      await expect(page).toHaveURL(/page=1.*quality=premium/);
      await assertShowcase(page, await expected('?quality=premium'));
      await expect(page.locator('input[name="quality"][value="premium"]')).toBeChecked();
      await page.locator('select[name="sort"]').selectOption('price-desc');
      if (!javaScriptEnabled) await page.locator(selectors.apply).click();
      await expect(page).toHaveURL(/sort=price-desc/);
      await assertShowcase(page, await expected('?quality=premium&sort=price-desc'));
      // A smaller page size gives the filtered dataset a real second page.
      await page.goto(`${routes.showcase}?quality=premium&pageSize=5&sort=price-desc`);
      const filtered = await expected('?quality=premium&pageSize=5&sort=price-desc');
      expect(filtered.products.pageCount).toBeGreaterThan(1);
      await page.locator('.showcase-pagination a[rel="next"]').click();
      await expect(page).toHaveURL(/page=2/);
      await expect(page).toHaveURL(/quality=premium/);
      await assertShowcase(
        page,
        await expected('?quality=premium&pageSize=5&sort=price-desc&page=2'),
      );
    });
  });
}
