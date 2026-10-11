import assert from 'node:assert/strict';
import test from 'node:test';
import { homeContent } from '@nir3/benchmark-shared/home';

test('home has the canonical five-section content hierarchy', () => {
  assert.ok(homeContent.hero.title);
  assert.equal(homeContent.categories.length, 6);
  assert.equal(homeContent.benefits.length, 3);
  assert.equal(homeContent.steps.length, 3);
  assert.ok(homeContent.cta.title);
});

test('all home images are local deterministic assets', () => {
  const paths = [
    ...homeContent.categories.map((category) => category.image),
    ...homeContent.brands.map((brand) => brand.image),
    ...homeContent.benefits.map((benefit) => benefit.icon),
    ...homeContent.steps.map((step) => step.image),
  ];
  assert.ok(paths.every((path) => path.startsWith('/assets/') || path.startsWith('/design/')));
  assert.ok(paths.every((path) => !path.includes('://')));
});

test('category cards lead to catalog navigation and only the hero links directly to a showcase', () => {
  assert.ok(homeContent.categories.every((category) => category.href.startsWith('/catalogs/')));
  assert.equal(homeContent.hero.primaryLink.href, '/showcases/motor-oils');
});
