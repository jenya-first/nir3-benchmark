import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin = process.env.BENCHMARK_ORIGIN ?? 'http://127.0.0.1:8080';
const output = process.env.ACCEPTANCE_DIR ?? 'artifacts/react-vite';
await mkdir(path.join(output, 'html'), { recursive: true });
const dataRequests = () =>
  new Set(
    execFileSync(
      'docker',
      ['compose', '-f', 'infra/compose.yaml', 'logs', '--no-log-prefix', 'benchmark-api'],
      { encoding: 'utf8' },
    )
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
      }),
  );
const rows = [];
for (const route of [
  '/',
  '/catalogs',
  '/showcases/motor-oils',
  '/products/synthetic-oil-5w30',
  '/benchmark/rendering/csr',
  '/benchmark/islands/24-light',
]) {
  const before = dataRequests();
  const response = await fetch(origin + route);
  const html = await response.text();
  const after = dataRequests();
  assert.equal(response.status, 200);
  assert.match(html, /<div id="root"><\/div>/);
  assert.doesNotMatch(html, /data-testid="(?:mode-)?product-card"|<h1|__INITIAL|astro-island/);
  const count = [...after].filter((id) => !before.has(id)).length;
  assert.equal(count, 0, `${route}: no runtime server data requests`);
  const name = route === '/' ? 'home' : route.split('/').filter(Boolean).join('-');
  await writeFile(path.join(output, 'html', name + '.html'), html);
  rows.push({
    route,
    status: response.status,
    businessHtml: false,
    runtimeServerDataRequests: count,
  });
}
await writeFile(
  path.join(output, 'api-request-counts.json'),
  JSON.stringify({ httpNavigation: rows }, null, 2),
);
console.log(JSON.stringify(rows, null, 2));
