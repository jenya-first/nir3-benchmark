import assert from 'node:assert/strict';
import test from 'node:test';
import { describe, quantile, summarize, toCsv } from './stats.mjs';

test('quantiles interpolate between closest ranks', () => {
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(quantile([1, 2, 3, 4], 0.25), 1.75);
  assert.equal(quantile([7], 0.75), 7);
  assert.equal(quantile([], 0.5), null);
});

test('descriptive statistics ignore missing values', () => {
  assert.deepEqual(describe([5, null, 1, 3, undefined]), {
    n: 3,
    median: 3,
    q1: 2,
    q3: 4,
    iqr: 2,
    min: 1,
    max: 5,
  });
  assert.equal(describe([null]).median, null);
});

test('failed navigations are counted per cell and excluded from statistics', () => {
  const base = {
    target: 'next',
    series: 'b',
    route: 'ssr',
    profile: 'desktop',
    cache: 'cold',
  };
  const rows = summarize([
    { ...base, run: 1, ttfbMs: 100 },
    { ...base, run: 2, ttfbMs: 300 },
    { ...base, run: 3, error: 'timeout' },
    { ...base, run: 4, ttfbMs: 900, errors: ['Page error'] },
    { ...base, route: 'ssg', run: 1, ttfbMs: 10 },
  ]);
  const ssr = rows.find((row) => row.route === 'ssr' && row.metric === 'ttfbMs');
  assert.equal(ssr.n, 2);
  assert.equal(ssr.failed, 2);
  assert.equal(ssr.median, 200);
  assert.equal(rows.find((row) => row.route === 'ssg' && row.metric === 'ttfbMs').median, 10);
});

test('CSV quotes text with separators and leaves missing values empty', () => {
  assert.equal(
    toCsv([{ route: 'a,b', value: 1.23456, missing: null }]),
    'route,value,missing\n"a,b",1.235,\n',
  );
});
