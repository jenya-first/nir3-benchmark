import { expect, type Page } from '@playwright/test';

export const routes = {
  home: '/',
  catalogs: '/catalogs',
  showcase: '/showcases/motor-oils',
  product: '/products/synthetic-oil-5w30',
  auxiliaryProduct: '/products/mag-endurance-plus-5w30-api-ck-4-acea-e6-e9-5',
} as const;
export const islandRoute = (variant: string) => `/benchmark/islands/${variant}`;
export const selectors = {
  cards: '[data-testid="product-card"]',
  modeCards: '[data-testid="mode-product-card"]',
  modeApp: '[data-testid="mode-app"]',
  purchase: '[data-testid="purchase-island"]',
  quantity: '[data-testid="cart-quantity"]',
  variants: '[data-testid="variant-option"]',
  apply: 'button[type="submit"]',
  islandCards: '[data-testid="island-card"]',
  readyIslands: '[data-testid="island-action"][data-ready="true"]',
} as const;
export const modeActions = [
  'premium',
  'clear-and-sort-desc',
  'page-2',
  'back',
  'back',
  'forward',
] as const;
export const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;
export const visualStates = [
  { name: 'home', route: routes.home },
  { name: 'catalogs', route: routes.catalogs },
  { name: 'showcase', route: routes.showcase },
  { name: 'showcase-premium', route: routes.showcase, action: 'premium' },
  { name: 'product', route: routes.product },
  { name: 'product-variant-2', route: routes.product, action: 'variant-2' },
] as const;

export async function orderedProductIds(page: Page, mode = false): Promise<number[]> {
  return page
    .locator(mode ? selectors.modeCards : selectors.cards)
    .evaluateAll((cards) => cards.map((card) => Number(card.getAttribute('data-product-id'))));
}

export async function assertShowcase(
  page: Page,
  expected: { products: { items: { id: number }[]; total: number } },
  mode = false,
) {
  expect(await orderedProductIds(page, mode)).toEqual(
    expected.products.items.map((item) => item.id),
  );
  if (!mode)
    await expect(page.getByTestId('product-count').locator('strong')).toHaveText(
      String(expected.products.total),
    );
}

export async function waitForMode(page: Page) {
  await expect(page.locator(selectors.modeApp)).toHaveAttribute('data-ready', 'true');
}

export async function waitForPurchase(page: Page) {
  await expect(page.locator(selectors.purchase)).toHaveAttribute('data-ready', 'true');
}

export async function applyModeAction(page: Page, action: (typeof modeActions)[number]) {
  const response = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/v1/showcases/motor-oils',
  );
  if (action === 'back') await page.goBack();
  else if (action === 'forward') await page.goForward();
  else if (action === 'page-2')
    await page.locator('.mode-pagination button').filter({ hasText: /^2$/ }).click();
  else {
    await page.locator('input[name="quality"][value="premium"]').setChecked(action === 'premium');
    if (action === 'clear-and-sort-desc')
      await page.locator('select[name="sort"]').selectOption('price-desc');
    await page.locator('.mode-filters button[type="submit"]').click();
  }
  await response;
  await waitForMode(page);
}

export async function businessDom(page: Page) {
  return page.locator(selectors.modeApp).evaluate((root) => {
    // Only diagnostics are excluded; cards, prices, filters, classes and content stay.
    const excluded = new Set(['data-testid', 'data-render-mode', 'data-ready', 'elementtiming']);
    // Adjacent text nodes form one text run: how a framework splits text is not business DOM.
    const textRuns = (nodes: Node[]) =>
      nodes.reduce<Node[]>((runs, node) => {
        const previous = runs.at(-1);
        if (node.nodeType === Node.TEXT_NODE && previous?.nodeType === Node.TEXT_NODE)
          runs[runs.length - 1] = document.createTextNode(
            (previous.textContent ?? '') + (node.textContent ?? ''),
          );
        else if (node.nodeType === Node.TEXT_NODE || node instanceof Element) runs.push(node);
        return runs;
      }, []);
    function visit(node: Node): unknown {
      if (node.nodeType === Node.TEXT_NODE)
        return node.textContent?.replace(/\s+/g, ' ').trim() || null;
      if (!(node instanceof Element)) return null;
      return {
        tag: node.tagName.toLowerCase(),
        attributes: Object.fromEntries(
          [...node.attributes]
            .filter((attribute) => !excluded.has(attribute.name))
            .map((attribute) => [attribute.name, attribute.value])
            .sort(([left], [right]) => left!.localeCompare(right!)),
        ),
        ...(node instanceof HTMLInputElement ? { checked: node.checked, value: node.value } : {}),
        ...(node instanceof HTMLSelectElement ? { value: node.value } : {}),
        children: textRuns([...node.childNodes])
          .map(visit)
          .filter((child) => child !== null),
      };
    }
    return visit(root);
  });
}

export async function waitForImages(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    }
    window.scrollTo(0, 0);
  });
  await expect
    .poll(() =>
      page
        .locator('img')
        .evaluateAll((images) =>
          images
            .filter(
              (image) =>
                image.getClientRects().length > 0 &&
                getComputedStyle(image).visibility !== 'hidden',
            )
            .every(
              (image) =>
                (image as HTMLImageElement).complete &&
                (image as HTMLImageElement).naturalWidth > 0,
            ),
        ),
    )
    .toBe(true);
}

// Element Timing entries are not in the performance timeline; a buffered observer returns them.
export async function elementTimingIdentifiers(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const identifiers: string[] = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            identifiers.push((entry as PerformanceEntry & { identifier: string }).identifier);
        }).observe({ type: 'element', buffered: true });
        setTimeout(() => resolve(identifiers), 100);
      }),
  );
}
