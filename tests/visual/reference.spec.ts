import { expect, test } from '@playwright/test';

const references = [
  ['home', '/'],
  ['catalogs', '/catalogs'],
  ['showcase', '/showcases/motor-oils'],
  ['product', '/products/synthetic-oil-5w30'],
] as const;

test.use({ viewport: { width: 1440, height: 1000 } });

for (const [name, route] of references) {
  test(`${name} desktop reference`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' });
    await expect(page).toHaveScreenshot(`${name}-desktop-${process.platform}.png`, {
      fullPage: true,
    });
  });
}
