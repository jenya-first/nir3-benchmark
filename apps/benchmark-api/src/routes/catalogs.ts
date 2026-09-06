import type { FastifyPluginAsync } from 'fastify';
import type { FixtureRepository } from '../repository/fixture-repository.js';
export const catalogsRoute: FastifyPluginAsync<{ repository: FixtureRepository }> = async (
  app,
  { repository },
) => {
  app.get('/v1/catalogs', async () => repository.getCatalogs());
  app.get<{ Params: { slug: string } }>(
    '/v1/catalogs/:slug',
    async (request, reply) =>
      repository.getCatalogBySlug(request.params.slug) ??
      reply
        .code(404)
        .send({ code: 'NOT_FOUND', message: `Catalog "${request.params.slug}" was not found` }),
  );
};
