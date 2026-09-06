import type { FastifyPluginAsync } from 'fastify';
import type { FixtureRepository } from '../repository/fixture-repository.js';
export const productsRoute: FastifyPluginAsync<{ repository: FixtureRepository }> = async (
  app,
  { repository },
) => {
  app.get<{ Params: { slug: string } }>(
    '/v1/products/:slug',
    async (request, reply) =>
      repository.getProductBySlug(request.params.slug) ??
      reply
        .code(404)
        .send({ code: 'NOT_FOUND', message: `Product "${request.params.slug}" was not found` }),
  );
  app.get<{ Params: { slug: string }; Querystring: { limit?: number } }>(
    '/v1/products/:slug/recommendations',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: { limit: { type: 'integer', minimum: 1, maximum: 8, default: 4 } },
        },
      },
    },
    async (request, reply) =>
      repository.getRecommendations(request.params.slug, request.query.limit ?? 4) ??
      reply
        .code(404)
        .send({ code: 'NOT_FOUND', message: `Product "${request.params.slug}" was not found` }),
  );
};
