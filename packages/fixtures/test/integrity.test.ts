import assert from 'node:assert/strict';
import test from 'node:test';
import { assertFixtureIntegrity, computeDatasetSha256, fixtureData } from '../src/index.js';

test('dataset preflight rejects changed content, version and broken references', () => {
  assert.doesNotThrow(() => assertFixtureIntegrity(fixtureData, '1.0.1'));
  assert.throws(() => assertFixtureIntegrity(fixtureData, '1.0.0'), /version/i);

  const changed = structuredClone(fixtureData);
  changed.products[0].card.title += ' changed';
  assert.throws(() => assertFixtureIntegrity(changed, '1.0.1'), /SHA-256/i);

  const broken = structuredClone(fixtureData);
  broken.recommendations[broken.products[0].card.slug] = ['missing-product'];
  broken.manifest.datasetSha256 = computeDatasetSha256(broken);
  assert.throws(() => assertFixtureIntegrity(broken, '1.0.1'), /recommendation|product/i);
});
