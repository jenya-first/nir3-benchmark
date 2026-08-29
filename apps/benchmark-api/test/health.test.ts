import assert from 'node:assert/strict';
import test from 'node:test';

import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

test('GET /health reports readiness', async () => {
  const app = createApp(readConfig({ BENCH_FIXED_DELAY_MS: '0' }), undefined, false);
  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });

  await app.close();
});
