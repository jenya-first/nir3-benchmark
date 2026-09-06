import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';

import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

const contractPath = path.resolve(import.meta.dirname, '../../../packages/contracts/openapi.yaml');
const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020').default;
const addFormats = require('ajv-formats').default;

test('every public response conforms to its OpenAPI schema', async () => {
  const document = parse(await readFile(contractPath, 'utf8')) as {
    components: { schemas: Record<string, unknown> };
  };
  const schemas = JSON.parse(
    JSON.stringify(document.components.schemas).replaceAll('#/components/schemas/', '#/$defs/'),
  ) as Record<string, unknown>;
  schemas.CatalogSummaryList = { type: 'array', items: { $ref: '#/$defs/CatalogSummary' } };
  schemas.ProductCardList = { type: 'array', items: { $ref: '#/$defs/ProductCard' } };
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = (name: string, value: unknown): void => {
    const check = ajv.compile({ $defs: schemas, $ref: `#/$defs/${name}` });
    assert.equal(check(value), true, `${name}: ${ajv.errorsText(check.errors)}`);
  };

  const app = createApp(readConfig({ BENCH_FIXED_DELAY_MS: '0' }), undefined, false);
  const cases = [
    ['/health', 'Health'],
    ['/v1/meta', 'DatasetMeta'],
    ['/v1/catalogs', 'CatalogSummaryList'],
    ['/v1/catalogs/oils', 'CatalogDetail'],
    ['/v1/showcases/motor-oils?page=1&pageSize=24&sort=price-asc', 'ShowcasePageResponse'],
    ['/v1/products/synthetic-oil-5w30', 'ProductDetail'],
    ['/v1/products/synthetic-oil-5w30/recommendations?limit=4', 'ProductCardList'],
    ['/v1/catalogs/missing', 'Error'],
    ['/v1/showcases/motor-oils?page=0', 'Error'],
  ] as const;

  for (const [url, schema] of cases) {
    const response = await app.inject({ method: 'GET', url });
    validate(schema, response.json());
  }
  await app.close();
});
