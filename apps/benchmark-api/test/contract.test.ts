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
    components: {
      schemas: Record<string, unknown>;
      responses: Record<string, { content: { 'application/json': { schema: unknown } } }>;
    };
    paths: Record<
      string,
      {
        get: {
          responses: Record<
            string,
            { $ref?: string; content?: { 'application/json': { schema: unknown } } }
          >;
        };
      }
    >;
  };
  const schemas = JSON.parse(
    JSON.stringify(document.components.schemas).replaceAll('#/components/schemas/', '#/$defs/'),
  ) as Record<string, unknown>;
  schemas.CatalogSummaryList = { type: 'array', items: { $ref: '#/$defs/CatalogSummary' } };
  schemas.ProductCardList = { type: 'array', items: { $ref: '#/$defs/ProductCard' } };
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = (template: string, status: number, value: unknown): void => {
    const response = document.paths[template]!.get.responses[String(status)];
    assert.ok(response, `${template}: undocumented status ${status}`);
    const resolved = response.$ref
      ? document.components.responses[response.$ref.split('/').at(-1)!]
      : response;
    assert.ok(resolved, `${template}: unresolved response reference`);
    const schema = JSON.parse(
      JSON.stringify(resolved.content!['application/json'].schema).replaceAll(
        '#/components/schemas/',
        '#/$defs/',
      ),
    );
    const check = ajv.compile({ $defs: schemas, ...schema });
    assert.equal(check(value), true, `${template} ${status}: ${ajv.errorsText(check.errors)}`);
  };

  const app = createApp(readConfig({ BENCH_FIXED_DELAY_MS: '0' }), undefined, false);
  const cases = [
    ['/health', '/health', 200],
    ['/v1/meta', '/v1/meta', 200],
    ['/v1/catalogs', '/v1/catalogs', 200],
    ['/v1/catalogs/oils', '/v1/catalogs/{slug}', 200],
    ['/v1/showcases/motor-oils?page=1&pageSize=24&sort=price-asc', '/v1/showcases/{slug}', 200],
    ['/v1/showcases/motor-oils?page=3', '/v1/showcases/{slug}', 200],
    ['/v1/showcases/motor-oils?quality=unknown', '/v1/showcases/{slug}', 400],
    ['/v1/showcases/motor-oils?page=0', '/v1/showcases/{slug}', 400],
    ['/v1/showcases/missing', '/v1/showcases/{slug}', 404],
    ['/v1/products/synthetic-oil-5w30', '/v1/products/{slug}', 200],
    [
      '/v1/products/synthetic-oil-5w30/recommendations?limit=4',
      '/v1/products/{slug}/recommendations',
      200,
    ],
    [
      '/v1/products/synthetic-oil-5w30/recommendations?limit=0',
      '/v1/products/{slug}/recommendations',
      400,
    ],
    ['/v1/catalogs/missing', '/v1/catalogs/{slug}', 404],
  ] as const;

  for (const [url, template, status] of cases) {
    const response = await app.inject({ method: 'GET', url });
    assert.equal(response.statusCode, status, url);
    validate(template, status, response.json());
  }
  await app.close();
});
