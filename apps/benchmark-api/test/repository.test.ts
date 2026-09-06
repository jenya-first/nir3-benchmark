import assert from 'node:assert/strict';
import test from 'node:test';
import { FixtureRepository, type GetShowcaseInput } from '../src/repository/fixture-repository.js';

const base: GetShowcaseInput = {
  slug: 'motor-oils',
  page: 1,
  pageSize: 24,
  sort: 'price-asc',
  quality: [],
  viscosity: [],
  brand: [],
};

test('repository filters before stable sorting and pagination', () => {
  const repository = new FixtureRepository();
  const first = repository.getShowcasePage(base)!;
  assert.equal(first.products.total, 48);
  assert.equal(first.products.items.length, 24);
  assert.equal(first.products.pageCount, 2);
  for (let index = 1; index < first.products.items.length; index++)
    assert.ok(
      first.products.items[index - 1]!.minPrice.amountMinor <=
        first.products.items[index]!.minPrice.amountMinor,
    );
  const quality = first.filters.find((item) => item.key === 'quality')!.options[0]!.value;
  const filtered = repository.getShowcasePage({ ...base, quality: [quality], pageSize: 48 })!;
  assert.ok(filtered.products.items.length > 0);
  assert.ok(filtered.products.items.every((item) => item.filterValues.quality === quality));
});

test('empty pages and missing resources have stable semantics', () => {
  const repository = new FixtureRepository();
  assert.deepEqual(repository.getShowcasePage({ ...base, page: 99 })!.products.items, []);
  assert.equal(repository.getShowcasePage({ ...base, slug: 'missing' }), null);
  assert.equal(repository.getProductBySlug('missing'), null);
  assert.equal(repository.getCatalogBySlug('missing'), null);
});

test('combined filters, price bounds and every sort mode are deterministic', () => {
  const repository = new FixtureRepository();
  const sample = repository.getShowcasePage(base)!.products.items[0]!;
  const combined = repository.getShowcasePage({
    ...base,
    pageSize: 48,
    quality: [sample.filterValues.quality],
    viscosity: [sample.filterValues.viscosity],
    brand: [sample.filterValues.brand],
    priceMin: sample.minPrice.amountMinor,
    priceMax: sample.minPrice.amountMinor,
  })!;
  assert.ok(combined.products.items.length > 0);
  assert.ok(
    combined.products.items.every(
      (item) =>
        item.filterValues.quality === sample.filterValues.quality &&
        item.filterValues.viscosity === sample.filterValues.viscosity &&
        item.filterValues.brand === sample.filterValues.brand &&
        item.minPrice.amountMinor === sample.minPrice.amountMinor,
    ),
  );

  const descending = repository.getShowcasePage({ ...base, pageSize: 48, sort: 'price-desc' })!
    .products.items;
  const byTitle = repository.getShowcasePage({ ...base, pageSize: 48, sort: 'title-asc' })!.products
    .items;
  for (let index = 1; index < descending.length; index++) {
    const previous = descending[index - 1]!;
    const current = descending[index]!;
    assert.ok(
      previous.minPrice.amountMinor > current.minPrice.amountMinor ||
        (previous.minPrice.amountMinor === current.minPrice.amountMinor &&
          previous.id < current.id),
    );
  }
  for (let index = 1; index < byTitle.length; index++) {
    const previous = byTitle[index - 1]!;
    const current = byTitle[index]!;
    assert.ok(
      previous.title < current.title ||
        (previous.title === current.title && previous.id < current.id),
    );
  }
});

test('returned values cannot mutate fixture state across 1000 calls', () => {
  const repository = new FixtureRepository();
  const expected = JSON.stringify(repository.getShowcasePage(base));
  const mutable = repository.getShowcasePage(base)!;
  mutable.products.items.splice(0, 10);
  mutable.filters[0]!.options.sort(() => -1);
  for (let index = 0; index < 1000; index++)
    assert.equal(JSON.stringify(repository.getShowcasePage(base)), expected);
});
