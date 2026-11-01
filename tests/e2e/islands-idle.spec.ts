import { expect, test } from '../support/test.js';
import { islandRoute, selectors } from '@nir3/test-kit';

// Lazy hydration variants, only for implementations with a framework idle hydration strategy.
for (const variant of ['1-none-idle', '24-light-idle', '48-heavy-idle']) {
  test(`islands ${variant} hydrates every zone when the browser is idle`, async ({ page }) => {
    const count = Number(variant.split('-')[0]);
    const response = await page.goto(islandRoute(variant));
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('islands-page')).toHaveAttribute('data-island-hydration', 'idle');
    await expect(page.locator(selectors.islandCards)).toHaveCount(count);
    await expect(page.locator(selectors.readyIslands)).toHaveCount(count);
    await expect
      .poll(() => page.evaluate(() => performance.getEntriesByName('nir3:island-ready').length))
      .toBe(count);
  });
}

test('idle island favorites persist after reload', async ({ page }) => {
  await page.goto(islandRoute('6-light-idle'));
  await expect(page.locator(selectors.readyIslands)).toHaveCount(6);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const actions = page.locator(selectors.readyIslands);
  await expect(actions).toHaveCount(6);
  await actions.nth(1).click();
  await expect(actions.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator(selectors.readyIslands)).toHaveCount(6);
  await expect(actions.nth(1)).toHaveAttribute('aria-pressed', 'true');
});
