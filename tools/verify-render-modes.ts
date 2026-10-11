import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = process.env.ASTRO_ORIGIN ?? 'http://127.0.0.1:8080';
const output = process.env.ACCEPTANCE_DIR ?? 'test-results/render-modes';
await mkdir(path.join(output, 'html'), { recursive: true });
const apiLogs = () =>
  execFileSync(
    'docker',
    ['compose', '-f', 'infra/compose.yaml', 'logs', '--no-log-prefix', 'benchmark-api'],
    { encoding: 'utf8' },
  );
const showcaseRequests = (logs: string) =>
  new Set(
    logs.split(/\r?\n/).flatMap((line) => {
      try {
        const entry = JSON.parse(line);
        return entry.msg === 'incoming request' && entry.req?.url?.startsWith('/v1/showcases/')
          ? [JSON.stringify([entry.time, entry.pid, entry.reqId])]
          : [];
      } catch {
        return [];
      }
    }),
  );
const counts: Record<string, number> = {};
const expectedTitle = 'Моторные масла';

const responses = [];
for (const mode of ['ssg', 'ssr', 'csr']) {
  const before = showcaseRequests(apiLogs());
  const response = await fetch(`${origin}/benchmark/rendering/${mode}`);
  if (!response.ok) throw new Error(`${mode.toUpperCase()} returned HTTP ${response.status}.`);
  const html = await response.text();
  const after = showcaseRequests(apiLogs());
  counts[mode] = [...after].filter((id) => !before.has(id)).length;
  assert.equal(counts[mode], mode === 'ssr' ? 1 : 0, `${mode}: runtime server API request count`);
  await writeFile(path.join(output, 'html', `${mode}.html`), html);
  responses.push({ mode, response, html });
}
const byMode = Object.fromEntries(responses.map((item) => [item.mode, item]));
for (const mode of ['ssg', 'ssr']) {
  const html = byMode[mode]!.html;
  if (!html.includes(expectedTitle))
    throw new Error(`${mode.toUpperCase()} HTML has no showcase title.`);
  if ((html.match(/data-testid="mode-product-card"/g) ?? []).length !== 24)
    throw new Error(`${mode.toUpperCase()} HTML does not contain 24 product cards.`);
}
if (byMode.csr!.html.includes('data-testid="mode-product-card"'))
  throw new Error('CSR source unexpectedly contains product cards.');
if (!byMode.csr!.html.includes('data-testid="mode-skeleton"'))
  throw new Error('CSR source has no fixed skeleton.');
if (!byMode.csr!.html.includes('client="only"'))
  throw new Error('CSR source has no client-only island marker.');
if (byMode.ssr!.response.headers.get('x-render-mode') !== 'ssr')
  throw new Error('SSR response has no X-Render-Mode header.');

const entry = (html: string) => html.match(/component-url="([^"]*ShowcaseModeApp[^"]*)"/)?.[1];
const entries = [entry(byMode.ssg!.html), entry(byMode.ssr!.html), entry(byMode.csr!.html)];
if (entries.some((item) => !item) || new Set(entries).size !== 1)
  throw new Error(`Hydration entries differ: ${entries.join(', ')}`);
const prerender = await readFile(
  'apps/astro/dist/client/benchmark/rendering/ssg/index.html',
  'utf8',
);
assert.equal(
  (prerender.match(/data-testid="mode-product-card"/g) ?? []).length,
  24,
  'SSG build prerender must exist',
);
await writeFile(
  path.join(output, 'api-request-counts.json'),
  JSON.stringify(
    { serverNavigation: counts, sharedHydrationEntry: entries[0], ssgPrerenderExists: true },
    null,
    2,
  ),
);
await writeFile(path.join(output, 'api-navigation.log'), apiLogs());
console.log(
  'Render modes verified: SSG and SSR contain 24 cards, CSR is a shell, hydration entry is shared.',
);
