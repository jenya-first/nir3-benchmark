import { expect, test } from '../../../../tests/support/test';
import { homeContent } from '@nir3/benchmark-shared/home';
import type { CatalogDetail, CatalogSummary } from '@nir3/benchmark-shared/api/types';
import { routes } from '@nir3/test-kit';

test('home uses shared content and performs zero API requests', async ({ page }) => {
  const dataRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) dataRequests.push(request.url());
  });
  await page.goto(routes.home);
  await expect(page).toHaveTitle('Масла и технические жидкости — NIR3 Benchmark');
  await expect(page.locator('#home-title')).toHaveText(homeContent.hero.title);
  expect(await page.locator('.legacy-category-card h3').allTextContents()).toEqual(
    homeContent.categories.map((item) => item.name),
  );
  expect(
    await page
      .locator('.legacy-category-card a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual(homeContent.categories.map((item) => item.href));
  await page.getByRole('link', { name: 'О магазине', exact: true }).first().click();
  await expect(page).toHaveURL(/#about$/);
  await expect(page.locator('#about')).toBeInViewport();
  expect(dataRequests).toEqual([]);
});

test('catalogs has a fixed loading UI, one initial request and six ordered API cards', async ({
  page,
}) => {
  const dataRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) dataRequests.push(request.url());
  });
  await page.route('**/api/v1/catalogs', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  const responsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/v1/catalogs',
  );
  await page.goto(routes.catalogs);
  await expect(page.getByTestId('catalog-loading')).toBeVisible();
  await expect(page.locator('.catalog-loading-card')).toHaveCount(6);
  await expect(page.locator('.catalog-card')).toHaveCount(0);
  const response = await responsePromise;
  const catalogs = ((await response.json()) as CatalogSummary[]).sort((a, b) => a.id - b.id);
  await expect(page.getByTestId('catalog-grid').locator('.catalog-card')).toHaveCount(6);
  expect(await page.locator('.catalog-card__title').allTextContents()).toEqual(
    catalogs.map((catalog) => catalog.name),
  );
  expect(await page.locator('.catalog-card__description').allTextContents()).toEqual(
    catalogs.map((catalog) => catalog.description),
  );
  expect(
    await page
      .locator('.catalog-card')
      .evaluateAll((cards) => cards.map((card) => card.getAttribute('href'))),
  ).toEqual(catalogs.map((catalog) => `/catalogs/${catalog.slug}`));
  expect(
    await page.locator('.catalog-card img').evaluateAll((images) =>
      images.map((image) => ({
        src: image.getAttribute('src'),
        alt: image.getAttribute('alt'),
        width: Number(image.getAttribute('width')),
        height: Number(image.getAttribute('height')),
      })),
    ),
  ).toEqual(
    catalogs.map(({ image }) => ({
      src: image.src,
      alt: image.alt,
      width: image.width,
      height: image.height,
    })),
  );
  expect(dataRequests).toHaveLength(1);
});

test('category links, deep reload and back/forward use browser API data', async ({ page }) => {
  await page.goto(routes.catalogs);
  await expect(page.getByTestId('catalog-grid').locator('.catalog-card')).toHaveCount(6);
  const link = page.locator('.catalog-card[href="/catalogs/motornye-masla"]');
  const responsePromise = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/v1/catalogs/motornye-masla',
  );
  await link.click();
  const catalog = (await (await responsePromise).json()) as CatalogDetail;
  await expect(page.locator('.catalog-page__title')).toHaveText(catalog.name);
  await expect(page.getByTestId('showcase-grid').locator('.catalog-card')).toHaveCount(
    catalog.showcases.length,
  );
  expect(
    await page.getByTestId('showcase-grid').locator('.catalog-card__title').allTextContents(),
  ).toEqual([...catalog.showcases].sort((a, b) => a.id - b.id).map((item) => item.name));
  await page.reload();
  await expect(page.locator('.catalog-page__title')).toHaveText(catalog.name);
  await page.goBack();
  await expect(page.getByTestId('catalog-grid').locator('.catalog-card')).toHaveCount(6);
  await page.goForward();
  await expect(page.locator('.catalog-page__title')).toHaveText(catalog.name);
  await page.getByTestId('showcase-grid').locator('.catalog-card').first().click();
  await expect(page.getByTestId('showcase-ready')).toBeVisible();
});

test('every category linked by home opens directly', async ({ page }) => {
  for (const item of homeContent.categories) {
    await page.goto(item.href);
    await expect(page.locator('.catalog-page__title')).toBeVisible();
    await expect(page.getByTestId('catalog-loading')).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
});
