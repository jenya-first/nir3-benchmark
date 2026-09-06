import type { FastifyPluginAsync } from 'fastify';
import type { FixtureRepository } from '../repository/fixture-repository.js';
export const metaRoute: FastifyPluginAsync<{
  repository: FixtureRepository;
  fixedDelayMs: number;
  cacheMode: 'none';
}> = async (app, options) => {
  app.get('/v1/meta', async () => {
    const {
      datasetVersion,
      datasetSha256,
      generatedAt,
      catalogCount,
      showcaseCount,
      productCount,
    } = options.repository.manifest;
    return {
      datasetVersion,
      datasetSha256,
      generatedAt,
      catalogCount,
      showcaseCount,
      productCount,
      fixedDelayMs: options.fixedDelayMs,
      cacheMode: options.cacheMode,
    };
  });
};
