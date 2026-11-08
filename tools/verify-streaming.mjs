import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Streamed SSR: the page shell leaves the server before the API data, and the data arrives in the
// same response. Implementations differ in what the shell contains (skeleton or page chrome).
const composeFiles = {
  astro: ['-f', 'infra/compose.yaml'],
  next: ['-f', 'infra/compose.yaml', '-f', 'infra/compose.next.yaml'],
  sveltekit: ['-f', 'infra/compose.yaml', '-f', 'infra/compose.sveltekit.yaml'],
};
const targetIndex = process.argv.indexOf('--target');
const app = targetIndex === -1 ? undefined : process.argv[targetIndex + 1];
if (!composeFiles[app]) throw new Error(`Use --target ${Object.keys(composeFiles).join('|')}.`);

const origin = process.env.BENCHMARK_ORIGIN ?? 'http://127.0.0.1:8080';
const output = process.env.ACCEPTANCE_DIR ?? `test-results/${app}`;
const route = '/benchmark/rendering/ssr-stream';
// The API delay is 150 ms; the shell must arrive clearly before the data.
const minimumShellLeadMs = 100;
await mkdir(output, { recursive: true });

const dataRequests = () =>
  execFileSync(
    'docker',
    ['compose', ...composeFiles[app], 'logs', '--no-log-prefix', 'benchmark-api'],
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
    });

const canonical = await (
  await fetch(`${origin}/api/v1/showcases/motor-oils?page=1&pageSize=24&sort=price-asc&delay=0`)
).json();
const firstTitle = canonical.products.items[0].title;

const attempts = [];
for (let attempt = 1; attempt <= 3; attempt++) {
  const before = new Set(dataRequests());
  const started = performance.now();
  const response = await fetch(origin + route);
  assert.equal(response.status, 200, route);
  assert.equal(response.headers.get('x-render-mode'), 'ssr-stream');
  const decoder = new TextDecoder();
  const chunks = [];
  for await (const chunk of response.body)
    chunks.push({ ms: performance.now() - started, text: decoder.decode(chunk, { stream: true }) });
  const completeMs = chunks.at(-1).ms;
  const html = chunks.map((chunk) => chunk.text).join('');
  const shell = chunks
    .filter((chunk) => chunk.ms <= completeMs - minimumShellLeadMs)
    .map((chunk) => chunk.text)
    .join('');
  await new Promise((resolve) => setTimeout(resolve, 500));
  const requests = dataRequests().filter((id) => !before.has(id)).length;
  assert.equal(requests, 1, `${route}: runtime server data requests`);
  assert.match(shell, /<main/, 'the page shell is sent before the API data');
  assert.ok(!shell.includes(firstTitle), 'the early shell must not contain showcase data');
  assert.ok(html.includes(firstTitle), 'the showcase data arrives in the same response');
  if (attempt === 1) await writeFile(path.join(output, 'ssr-stream.html'), html);
  attempts.push({
    attempt,
    firstChunkMs: Number(chunks[0].ms.toFixed(1)),
    completeMs: Number(completeMs.toFixed(1)),
    shellBytes: Buffer.byteLength(shell),
    totalBytes: Buffer.byteLength(html),
    chunks: chunks.length,
    shellHasSkeleton: shell.includes('data-testid="mode-skeleton"'),
    runtimeServerDataRequests: requests,
  });
}
await writeFile(path.join(output, 'streaming.json'), JSON.stringify({ route, attempts }, null, 2));
console.log(JSON.stringify(attempts, null, 2));
console.log(`${app} streaming checks PASS: ${attempts.length} streamed responses.`);
