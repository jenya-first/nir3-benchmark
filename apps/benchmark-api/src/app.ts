import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';

import type { ApiConfig } from './config.js';
import { readConfig } from './config.js';
import { installBenchmarkHooks } from './middleware/benchmark-headers.js';
import { FixtureRepository } from './repository/fixture-repository.js';
import { catalogsRoute } from './routes/catalogs.js';
import { healthRoute } from './routes/health.js';
import { metaRoute } from './routes/meta.js';
import { productsRoute } from './routes/products.js';
import { showcasesRoute } from './routes/showcases.js';

export function createApp(
  config: ApiConfig = readConfig(),
  repository = new FixtureRepository(),
  logger = true,
): FastifyInstance {
  if (config.datasetVersion !== repository.manifest.datasetVersion)
    throw new Error(
      `Dataset version mismatch: expected ${config.datasetVersion}, loaded ${repository.manifest.datasetVersion}`,
    );
  const app = Fastify({ logger });
  app.setErrorHandler((error, _request, reply) => {
    if (error.validation)
      return reply.status(400).send({ code: 'INVALID_QUERY', message: error.message });
    app.log.error(error);
    return reply.status(error.statusCode && error.statusCode >= 400 ? error.statusCode : 500).send({
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });
  installBenchmarkHooks(app, {
    datasetVersion: config.datasetVersion,
    fixedDelayMs: config.fixedDelayMs,
  });
  app.register(cors, {
    origin: config.allowedOrigins,
    methods: ['GET'],
    exposedHeaders: ['X-Dataset-Version', 'X-Request-ID', 'Server-Timing'],
  });
  app.register(healthRoute);
  app.register(metaRoute, {
    repository,
    fixedDelayMs: config.fixedDelayMs,
    cacheMode: config.cacheMode,
  });
  app.register(catalogsRoute, { repository });
  app.register(showcasesRoute, { repository });
  app.register(productsRoute, { repository });
  return app;
}
