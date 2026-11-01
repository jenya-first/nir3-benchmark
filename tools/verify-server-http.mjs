import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Server-rendering implementations differ only in how prerendering and browser bundles show up.
const targets = {
  next: {
    composeFile: 'infra/compose.next.yaml',
    // The standalone server marks prerendered responses; request-time responses are no-store.
    prerendered: async (_route, response) => Boolean(response.headers.get('x-nextjs-prerender')),
    requestTimeCacheControl: /no-store/,
    browserBundle: 'apps/next/.next/static/chunks',
  },
  sveltekit: {
    composeFile: 'infra/compose.sveltekit.yaml',
    // adapter-node serves prerendered routes as files written by the build.
    prerendered: (route) =>
      access(`apps/sveltekit/build/prerendered/${route === '/' ? 'index' : route.slice(1)}.html`)
        .then(() => true)
        .catch(() => false),
    requestTimeCacheControl: null,
    browserBundle: 'apps/sveltekit/build/client/_app/immutable',
  },
  nuxt: {
    composeFile: 'infra/compose.nuxt.yaml',
    // Nitro serves prerendered routes as public files written by the build.
    prerendered: (route) =>
      access(`apps/nuxt/.output/public${route === '/' ? '' : route}/index.html`)
        .then(() => true)
        .catch(() => false),
    requestTimeCacheControl: null,
    browserBundle: 'apps/nuxt/.output/public/_nuxt',
  },
};
const targetIndex = process.argv.indexOf('--target');
const app = targetIndex === -1 ? undefined : process.argv[targetIndex + 1];
const target = targets[app];
if (!target) throw new Error(`Use --target ${Object.keys(targets).join('|')}.`);

const origin = process.env.BENCHMARK_ORIGIN ?? 'http://127.0.0.1:8080';
const output = process.env.ACCEPTANCE_DIR ?? `test-results/${app}`;
await mkdir(path.join(output, 'html'), { recursive: true });
const composeFiles = ['-f', 'infra/compose.yaml', '-f', target.composeFile];
const dataRequests = () =>
  execFileSync('docker', ['compose', ...composeFiles, 'logs', '--no-log-prefix', 'benchmark-api'], {
    encoding: 'utf8',
  })
    .split(/\r?\n/)
    .flatMap((line) => {
      try {
        const entry = JSON.parse(line);
        return entry.msg === 'incoming request' && entry.req?.url?.startsWith('/v1/')
          ? [JSON.stringify([entry.time, entry.pid, entry.reqId])]
          : [];
      } catch {
        return [];
      }
    });
const count = (html, testId) =>
  (html.match(new RegExp(`data-testid="${testId}"`, 'g')) ?? []).length;

// Server data requests of one navigation, prerender evidence and content visible before JavaScript.
const routes = [
  {
    route: '/',
    serverDataRequests: 0,
    prerendered: true,
    check: (html) => assert.match(html, /id="home-title"/),
  },
  {
    route: '/catalogs',
    serverDataRequests: 0,
    prerendered: true,
    check: (html) => assert.equal((html.match(/class="catalog-card"/g) ?? []).length, 6),
  },
  {
    route: '/showcases/motor-oils',
    serverDataRequests: 1,
    prerendered: false,
    check: (html) => assert.equal(count(html, 'product-card'), 24),
  },
  {
    route: '/products/synthetic-oil-5w30',
    serverDataRequests: 2,
    prerendered: false,
    check: (html) => {
      assert.equal(count(html, 'recommendation-card'), 4);
      assert.equal(count(html, 'purchase-island'), 1);
      assert.equal(count(html, 'gallery-island'), 1);
    },
  },
  {
    route: '/benchmark/rendering/ssg',
    serverDataRequests: 0,
    prerendered: true,
    check: (html) => assert.equal(count(html, 'mode-product-card'), 24),
  },
  {
    route: '/benchmark/rendering/ssr',
    serverDataRequests: 1,
    prerendered: false,
    check: (html) => assert.equal(count(html, 'mode-product-card'), 24),
  },
  {
    route: '/benchmark/islands/24-light',
    serverDataRequests: 1,
    prerendered: false,
    check: (html) => {
      assert.equal(count(html, 'island-card'), 24);
      assert.equal(count(html, 'island-action'), 24);
    },
  },
  {
    route: '/benchmark/rendering/csr',
    serverDataRequests: 0,
    prerendered: true,
    check: (html) => {
      assert.equal(count(html, 'mode-product-card'), 0);
      assert.equal(count(html, 'mode-skeleton'), 1);
    },
  },
];
const rows = [];
// Request-time routes are fetched twice to show that the second navigation is not a cache hit.
for (const { route, serverDataRequests, prerendered, check } of routes)
  for (let attempt = 1; attempt <= (prerendered ? 1 : 2); attempt++) {
    const before = new Set(dataRequests());
    const response = await fetch(origin + route);
    const html = await response.text();
    await new Promise((resolve) => setTimeout(resolve, 500));
    const requests = dataRequests().filter((id) => !before.has(id)).length;
    assert.equal(response.status, 200, route);
    assert.equal(requests, serverDataRequests, `${route}: runtime server data requests`);
    assert.equal(await target.prerendered(route, response), prerendered, `${route}: prerender`);
    if (!prerendered && target.requestTimeCacheControl)
      assert.match(response.headers.get('cache-control') ?? '', target.requestTimeCacheControl);
    check(html);
    const name = route === '/' ? 'home' : route.split('/').filter(Boolean).join('-');
    if (attempt === 1) await writeFile(path.join(output, 'html', `${name}.html`), html);
    rows.push({
      route,
      attempt,
      status: response.status,
      prerendered,
      cacheControl: response.headers.get('cache-control'),
      renderMode: response.headers.get('x-render-mode'),
      runtimeServerDataRequests: requests,
    });
  }
assert.equal(rows.find((row) => row.route === '/benchmark/rendering/ssr').renderMode, 'ssr');

// Fixtures are server/build-only: no browser chunk may contain the fixture product model.
const bundle = path.resolve(target.browserBundle);
const files = (await readdir(bundle, { recursive: true })).filter((file) => file.endsWith('.js'));
assert.ok(files.length > 0, `${app} browser chunks are missing; run the production build first.`);
for (const file of files)
  assert.doesNotMatch(
    await readFile(path.join(bundle, file), 'utf8'),
    /showcaseSlug/,
    `${file} contains fixtures`,
  );

await writeFile(
  path.join(output, 'api-request-counts.json'),
  JSON.stringify(
    { httpNavigation: rows, browserChunks: files.length, fixturesInClient: false },
    null,
    2,
  ),
);
console.log(JSON.stringify(rows, null, 2));
console.log(
  `${app} HTTP checks PASS: ${rows.length} navigations, ${files.length} browser chunks without fixtures.`,
);
