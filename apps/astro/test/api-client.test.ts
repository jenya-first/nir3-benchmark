import assert from 'node:assert/strict';
import test from 'node:test';
import { BenchmarkApiError } from '@nir3/benchmark-shared/api/errors';
import { requestJson, resolveApiUrl } from '@nir3/benchmark-shared/api/request';
import {
  parseShowcaseQuery,
  serializeCanonicalShowcaseQuery,
  serializeShowcaseQuery,
  ShowcaseQueryError,
} from '@nir3/benchmark-shared/api/query';
import { getBuildFixtureData } from '../src/lib/repository/build-repository.js';

const baseOptions = {
  origin: 'http://api.benchmark.local',
  expectedDatasetVersion: '1.0.1',
  timeoutMs: 50,
};

test('preserves the API base path with and without a trailing slash', () => {
  for (const base of ['http://127.0.0.1:8080/api', 'http://127.0.0.1:8080/api/'])
    assert.equal(
      resolveApiUrl(base, '/v1/showcases/motor-oils?page=2').href,
      'http://127.0.0.1:8080/api/v1/showcases/motor-oils?page=2',
    );
  assert.equal(
    resolveApiUrl('http://127.0.0.1:4100', '/v1/showcases/motor-oils').href,
    'http://127.0.0.1:4100/v1/showcases/motor-oils',
  );
});

test('serializes repeatable filters in stable order', () => {
  assert.equal(
    serializeShowcaseQuery({
      page: 2,
      sort: 'price-desc',
      quality: ['standard', 'premium', 'premium'],
      brand: ['maslo'],
    }),
    '?page=2&sort=price-desc&quality=premium&quality=standard&brand=maslo',
  );
});

test('parses showcase defaults, repeated arrays and a stable canonical URL', () => {
  const query = parseShowcaseQuery(
    new URLSearchParams('brand=zeta&quality=premium&brand=alpha&page=2&sort=price-desc'),
  );
  assert.deepEqual(query, {
    page: 2,
    pageSize: 24,
    sort: 'price-desc',
    quality: ['premium'],
    viscosity: [],
    brand: ['alpha', 'zeta'],
  });
  assert.equal(
    serializeCanonicalShowcaseQuery(query),
    '?page=2&sort=price-desc&quality=premium&brand=alpha&brand=zeta',
  );
});

test('rejects malformed showcase scalar parameters', () => {
  assert.throws(() => parseShowcaseQuery(new URLSearchParams('page=0')), ShowcaseQueryError);
  assert.throws(() => parseShowcaseQuery(new URLSearchParams('pageSize=49')), ShowcaseQueryError);
  assert.throws(() => parseShowcaseQuery(new URLSearchParams('sort=random')), ShowcaseQueryError);
  assert.throws(
    () => parseShowcaseQuery(new URLSearchParams('priceMin=200&priceMax=100')),
    ShowcaseQueryError,
  );
});

test('returns JSON when status and dataset version are valid', async () => {
  const value = await requestJson<{ ok: boolean }>('/v1/test', {
    ...baseOptions,
    fetchImpl: async () =>
      new Response('{"ok":true}', { headers: { 'X-Dataset-Version': '1.0.1' } }),
  });
  assert.deepEqual(value, { ok: true });
});

test('maps non-success responses to HTTP_ERROR', async () => {
  await assert.rejects(
    requestJson('/v1/test', {
      ...baseOptions,
      fetchImpl: async () => new Response('{}', { status: 503 }),
    }),
    (error: unknown) =>
      error instanceof BenchmarkApiError && error.code === 'HTTP_ERROR' && error.status === 503,
  );
});

test('rejects a missing or different dataset version', async () => {
  await assert.rejects(
    requestJson('/v1/test', { ...baseOptions, fetchImpl: async () => new Response('{}') }),
    (error: unknown) =>
      error instanceof BenchmarkApiError && error.code === 'DATASET_VERSION_MISMATCH',
  );
});

test('maps an invalid JSON response', async () => {
  await assert.rejects(
    requestJson('/v1/test', {
      ...baseOptions,
      fetchImpl: async () =>
        new Response('not-json', { headers: { 'X-Dataset-Version': '1.0.1' } }),
    }),
    (error: unknown) => error instanceof BenchmarkApiError && error.code === 'INVALID_RESPONSE',
  );
});

test('aborts and maps a timed out request', async () => {
  const fetchImpl: typeof fetch = async (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
    });
  await assert.rejects(
    requestJson('/v1/test', { ...baseOptions, timeoutMs: 5, fetchImpl }),
    (error: unknown) => error instanceof BenchmarkApiError && error.code === 'TIMEOUT',
  );
});

test('does not start fetch when the caller signal is already aborted', async () => {
  const controller = new AbortController();
  controller.abort();
  let fetchCalls = 0;
  await assert.rejects(
    requestJson('/v1/test', {
      ...baseOptions,
      signal: controller.signal,
      fetchImpl: async () => {
        fetchCalls++;
        throw new Error('fetch should not start');
      },
    }),
    (error: unknown) => error instanceof BenchmarkApiError && error.code === 'ABORTED',
  );
  assert.equal(fetchCalls, 0);
});

test('maps cancellation during a request without treating it as a network error', async () => {
  const controller = new AbortController();
  const request = requestJson('/v1/test', {
    ...baseOptions,
    signal: controller.signal,
    fetchImpl: async (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
      }),
  });
  controller.abort();
  await assert.rejects(
    request,
    (error: unknown) => error instanceof BenchmarkApiError && error.code === 'ABORTED',
  );
});

test('build-time fixtures assert the expected dataset version', () => {
  assert.equal(getBuildFixtureData('1.0.1').manifest.datasetVersion, '1.0.1');
  assert.throws(() => getBuildFixtureData('2.0.0'), /Build dataset version mismatch/);
});
