import type { FastifyPluginAsync } from 'fastify';
import type { FixtureRepository, Sort } from '../repository/fixture-repository.js';
type Value = string | string[] | undefined;
interface Query {
  page?: number;
  pageSize?: number;
  sort?: Sort;
  quality?: Value;
  viscosity?: Value;
  brand?: Value;
  priceMin?: number;
  priceMax?: number;
}
const values = (value: Value): string[] =>
  value === undefined ? [] : Array.isArray(value) ? [...value] : [value];
export const showcasesRoute: FastifyPluginAsync<{ repository: FixtureRepository }> = async (
  app,
  { repository },
) => {
  app.get<{ Params: { slug: string }; Querystring: Query }>(
    '/v1/showcases/:slug',
    {
      schema: {
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            page: { type: 'integer', minimum: 1, default: 1 },
            pageSize: { type: 'integer', minimum: 1, maximum: 48, default: 24 },
            sort: {
              type: 'string',
              enum: ['price-asc', 'price-desc', 'title-asc'],
              default: 'price-asc',
            },
            quality: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
            viscosity: {
              anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
            },
            brand: { anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] },
            priceMin: { type: 'integer', minimum: 0 },
            priceMax: { type: 'integer', minimum: 0 },
          },
        },
      },
    },
    async (request, reply) => {
      const query = request.query;
      if (
        query.priceMin !== undefined &&
        query.priceMax !== undefined &&
        query.priceMin > query.priceMax
      )
        return reply
          .code(400)
          .send({ code: 'INVALID_QUERY', message: 'priceMin must not exceed priceMax' });
      const result = repository.getShowcasePage({
        slug: request.params.slug,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 24,
        sort: query.sort ?? 'price-asc',
        quality: values(query.quality),
        viscosity: values(query.viscosity),
        brand: values(query.brand),
        ...(query.priceMin === undefined ? {} : { priceMin: query.priceMin }),
        ...(query.priceMax === undefined ? {} : { priceMax: query.priceMax }),
      });
      if (result) {
        for (const key of ['quality', 'viscosity', 'brand'] as const) {
          const allowed = new Set(
            result.filters
              .find((filter) => filter.key === key)
              ?.options.map((option) => option.value),
          );
          const unknown = values(query[key]).find((value) => !allowed.has(value));
          if (unknown !== undefined)
            return reply.code(400).send({
              code: 'INVALID_QUERY',
              message: `Unknown ${key} filter value: ${unknown}`,
            });
        }
      }
      return (
        result ??
        reply
          .code(404)
          .send({ code: 'NOT_FOUND', message: `Showcase "${request.params.slug}" was not found` })
      );
    },
  );
};
