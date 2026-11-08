import type { APIRequestContext, Page, Request } from '@playwright/test';
import {
  applyModeAction,
  assertShowcase,
  businessDom,
  modeActions,
  waitForMode,
} from '@nir3/test-kit';
import { expect } from './test.js';

// Opens one experiment B mode with a non-canonical query, checks the normalized entry and the
// initial browser API count, then records the business DOM after each canonical action.
export async function captureModeSequence(
  page: Page,
  request: APIRequestContext,
  mode: string,
  initialBrowserRequests: number,
) {
  let count = 0;
  const onRequest = (item: Request) => {
    if (new URL(item.url()).pathname === '/api/v1/showcases/motor-oils') count++;
  };
  page.on('request', onRequest);
  await page.goto(`/benchmark/rendering/${mode}?page=2&quality=premium&sort=price-desc`);
  await waitForMode(page);
  await expect(page).toHaveURL(new RegExp(`/benchmark/rendering/${mode}$`));
  expect(count).toBe(initialBrowserRequests);
  const snapshots: unknown[] = [];
  const capture = async () => {
    const query = new URL(page.url()).search;
    await assertShowcase(
      page,
      await (await request.get(`/api/v1/showcases/motor-oils${query}`)).json(),
      true,
    );
    snapshots.push(await businessDom(page));
  };
  await capture();
  for (const action of modeActions) {
    await applyModeAction(page, action);
    await capture();
  }
  page.off('request', onRequest);
  return { initialBrowserRequests: count, snapshots };
}
