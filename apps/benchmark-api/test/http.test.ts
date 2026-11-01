import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

const config = readConfig({
  PORT: '4000',
  BENCH_FIXED_DELAY_MS: '0',
  BENCH_DATASET_VERSION: '1.0.1',
});

test('all public GET routes and stable errors respond as contracted', async () => {
  const app = createApp(config, undefined, false);
  const cases = [
    ['/health', 200],
    ['/v1/meta', 200],
    ['/v1/catalogs', 200],
    ['/v1/catalogs/oils', 200],
    ['/v1/showcases/motor-oils?page=1&pageSize=24&sort=price-asc&quality=standard', 200],
    ['/v1/products/synthetic-oil-5w30', 200],
    ['/v1/products/synthetic-oil-5w30/recommendations?limit=4', 200],
    ['/v1/catalogs/missing', 404],
    ['/v1/products/missing', 404],
    ['/v1/showcases/missing', 404],
    ['/v1/showcases/motor-oils?priceMin=200&priceMax=100', 400],
    ['/v1/showcases/motor-oils?page=0', 400],
    ['/v1/showcases/motor-oils?quality=unknown', 400],
    ['/v1/showcases/motor-oils?viscosity=unknown', 400],
    ['/v1/showcases/motor-oils?brand=unknown', 400],
  ] as const;
  for (const [url, status] of cases)
    assert.equal((await app.inject({ method: 'GET', url })).statusCode, status, url);
  assert.deepEqual(
    (await app.inject({ method: 'GET', url: '/v1/showcases/motor-oils?page=0' })).json(),
    {
      code: 'INVALID_QUERY',
      message: 'querystring/page must be >= 1',
    },
  );
  await app.close();
});

test('unknown filters have one INVALID_QUERY policy', async () => {
  const app = createApp(config, undefined, false);
  for (const key of ['quality', 'viscosity', 'brand']) {
    const response = await app.inject({
      method: 'GET',
      url: `/v1/showcases/motor-oils?${key}=unknown`,
    });
    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.json(), {
      code: 'INVALID_QUERY',
      message: `Unknown ${key} filter value: unknown`,
    });
  }
  await app.close();
});

test('nonzero jitter is rejected and timing reports only applied delay', async () => {
  assert.throws(() => readConfig({ BENCH_JITTER_MS: '1' }), /jitter/i);
  const app = createApp({ ...config, fixedDelayMs: 25 }, undefined, false);
  const valid = await app.inject({ method: 'GET', url: '/v1/catalogs' });
  const invalid = await app.inject({ method: 'GET', url: '/v1/showcases/motor-oils?page=0' });
  assert.match(String(valid.headers['server-timing']), /^fixed-delay;dur=25, handler;dur=/);
  assert.match(String(invalid.headers['server-timing']), /^fixed-delay;dur=0, handler;dur=/);
  await app.close();
});

test('data responses include deterministic benchmark headers and health has no delay headers', async () => {
  const app = createApp(config, undefined, false);
  const health = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(health.headers['server-timing'], undefined);
  const data = await app.inject({
    method: 'GET',
    url: '/v1/meta',
    headers: { 'x-request-id': 'test-request' },
  });
  assert.equal(data.headers['x-dataset-version'], '1.0.1');
  assert.equal(data.headers['cache-control'], 'no-store');
  assert.match(String(data.headers['server-timing']), /^fixed-delay;dur=0, handler;dur=/);
  assert.equal(data.headers['x-request-id'], 'test-request');
  await app.close();
});

test('100 identical requests produce byte-equivalent bodies and no network fetch', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('External network access is forbidden');
  };
  const app = createApp(config, undefined, false);
  try {
    const hashes = new Set<string>();
    for (let index = 0; index < 100; index++) {
      const response = await app.inject({
        method: 'GET',
        url: '/v1/showcases/motor-oils?page=1&pageSize=24&sort=price-desc&quality=standard&quality=premium',
      });
      assert.equal(response.statusCode, 200);
      hashes.add(createHash('sha256').update(response.body).digest('hex'));
    }
    assert.equal(hashes.size, 1);
  } finally {
    globalThis.fetch = originalFetch;
    await app.close();
  }
});

test('documented development origins can read dataset and timing headers', async () => {
  const app = createApp(config, undefined, false);
  for (const origin of ['http://localhost:4321', 'http://127.0.0.1:4321']) {
    const response = await app.inject({
      method: 'GET',
      url: '/v1/catalogs',
      headers: { origin },
    });
    assert.equal(response.headers['access-control-allow-origin'], origin);
    const exposed = String(response.headers['access-control-expose-headers']).toLowerCase();
    for (const header of ['x-dataset-version', 'x-request-id', 'server-timing'])
      assert.ok(exposed.includes(header), `${origin}: ${header} not exposed`);
  }
  await app.close();
});

test('configured fixed delay is applied to data but not health', async () => {
  const app = createApp({ ...config, fixedDelayMs: 25 }, undefined, false);
  // The first request initializes the application; it must not be one of the timed requests.
  await app.inject({ method: 'GET', url: '/health' });
  const healthStart = performance.now();
  await app.inject({ method: 'GET', url: '/health' });
  const healthElapsed = performance.now() - healthStart;
  const dataStart = performance.now();
  await app.inject({ method: 'GET', url: '/v1/catalogs' });
  const dataElapsed = performance.now() - dataStart;
  assert.ok(dataElapsed >= 20, `data elapsed ${dataElapsed}`);
  assert.ok(dataElapsed > healthElapsed, `health ${healthElapsed}, data ${dataElapsed}`);
  await app.close();
});

test('the delay query parameter overrides the configured delay for one request', async () => {
  const app = createApp({ ...config, fixedDelayMs: 200 }, undefined, false);
  const started = performance.now();
  const overridden = await app.inject({
    method: 'GET',
    url: '/v1/showcases/motor-oils?pageSize=48&delay=0',
  });
  const elapsed = performance.now() - started;
  assert.equal(overridden.statusCode, 200);
  assert.equal(overridden.json().products.items.length, 48);
  assert.match(String(overridden.headers['server-timing']), /^fixed-delay;dur=0, handler;dur=/);
  assert.ok(elapsed < 150, `override elapsed ${elapsed}`);
  const longer = await app.inject({ method: 'GET', url: '/v1/catalogs?delay=30' });
  assert.match(String(longer.headers['server-timing']), /^fixed-delay;dur=30, handler;dur=/);
  for (const url of [
    '/v1/catalogs?delay=-1',
    '/v1/catalogs?delay=1.5',
    '/v1/catalogs?delay=10001',
    '/v1/products/synthetic-oil-5w30?delay=fast',
  ]) {
    const response = await app.inject({ method: 'GET', url });
    assert.equal(response.statusCode, 400, url);
    assert.equal(response.json().code, 'INVALID_QUERY', url);
  }
  await app.close();
});
