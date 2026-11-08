import { readFile } from 'node:fs/promises';
import { expect, test } from '../support/test.js';
import { captureModeSequence } from '../support/modes.js';

// Streamed SSR, only for implementations with a framework streaming mechanism. Streaming itself
// (the shell before the data, one response) is verified over HTTP by tools/verify-streaming.mjs.
test('streamed SSR shares the business DOM, actions and history of experiment B', async ({
  page,
  request,
}) => {
  const stream = await captureModeSequence(page, request, 'ssr-stream', 0);
  const ssg = await captureModeSequence(page, request, 'ssg', 0);
  expect(stream.snapshots).toEqual(ssg.snapshots);
  const referenceFile = process.env.BENCHMARK_REFERENCE_DOM;
  if (referenceFile) {
    const reference = JSON.parse(await readFile(referenceFile, 'utf8'));
    expect(stream.snapshots).toEqual(reference.snapshots.ssg);
  }
});

test('streamed SSR hydrates without an initial API refetch', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (item) => {
    if (item.url().includes('/api/v1/showcases/')) apiRequests.push(item.url());
  });
  const response = await page.goto('/benchmark/rendering/ssr-stream', { waitUntil: 'networkidle' });
  expect(response?.status()).toBe(200);
  await expect(page.getByTestId('mode-product-card')).toHaveCount(24);
  expect(apiRequests).toEqual([]);
});
