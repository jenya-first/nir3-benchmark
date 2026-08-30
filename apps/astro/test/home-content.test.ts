import assert from 'node:assert/strict';
import test from 'node:test';
import { homeContent } from '../src/content/home.js';

test('home has the canonical five-section content hierarchy', () => {
  assert.ok(homeContent.hero.title);
  assert.equal(homeContent.categories.length, 6);
  assert.equal(homeContent.benefits.length, 3);
  assert.equal(homeContent.steps.length, 3);
  assert.ok(homeContent.cta.title);
});

test('all home images are local deterministic assets', () => {
  const paths = [homeContent.hero.image.src, ...homeContent.categories.map((category) => category.image)];
  assert.ok(paths.every((path) => path.startsWith('/assets/') && !path.includes('://')));
  assert.equal(homeContent.hero.image.width, 1280);
  assert.equal(homeContent.hero.image.height, 720);
});
