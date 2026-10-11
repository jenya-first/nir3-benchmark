import { expect, test } from '../support/test.js';
import { selectors, viewports, visualStates, waitForImages, waitForPurchase } from '@nir3/test-kit';

test.skip(process.platform !== 'linux', 'The primary visual baseline is Linux/Chromium.');
for (const [viewportName, viewport] of Object.entries(viewports)) {
  test.describe(viewportName, () => {
    test.use({ viewport });
    for (const state of visualStates) {
      test(`${state.name} ${viewportName} reference`, async ({ page }) => {
        await page.goto(state.route);
        if (state.name.startsWith('product')) await waitForPurchase(page);
        if ('action' in state && state.action === 'premium') {
          await page.locator('input[name="quality"][value="premium"]').check();
          await expect(page).toHaveURL(/quality=premium/);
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
        await expect(page).toHaveScreenshot(`${state.name}-${viewportName}-linux.png`, {
          fullPage: true,
        });
      });
    }
  });
}
