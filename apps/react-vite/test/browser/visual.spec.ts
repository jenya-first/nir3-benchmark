import { expect, test } from '../../../../tests/support/test';
import { selectors, visualStates, viewports, waitForImages, waitForPurchase } from '@nir3/test-kit';

test.skip(process.platform !== 'linux', 'The shared visual references use Linux Chromium.');
for (const [viewportName, viewport] of Object.entries(viewports)) {
  test.describe(viewportName, () => {
    test.use({ viewport });
    for (const state of visualStates) {
      const { name, route } = state;
      test(`${name} matches the shared reference`, async ({ page }) => {
        await page.goto(route);
        if (name === 'catalogs')
          await expect(page.getByTestId('catalog-grid').locator('.catalog-card')).toHaveCount(6);
        else if (name === 'home') await expect(page.locator('#home-title')).toBeVisible();
        else if (name.startsWith('showcase'))
          await expect(page.getByTestId('showcase-ready')).toBeVisible();
        else await waitForPurchase(page);
        if ('action' in state && state.action === 'premium') {
          await page.locator('input[name="quality"][value="premium"]').check();
          await expect(page).toHaveURL(/quality=premium/);
          await expect(page.getByTestId('showcase-ready')).toBeVisible();
          await expect(page.locator('input[name="quality"][value="premium"]')).toBeChecked();
        }
        if ('action' in state && state.action === 'variant-2') {
          await page.locator(selectors.variants).nth(1).click();
          await expect(page.locator(selectors.variants).nth(1)).toHaveAttribute(
            'aria-pressed',
            'true',
          );
        }
        await waitForImages(page);
        await expect(page).toHaveScreenshot(`${name}-${viewportName}-linux.png`, {
          fullPage: true,
        });
      });
    }
  });
}
