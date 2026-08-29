import Fastify, { type FastifyInstance } from 'fastify';

import { healthRoute } from './routes/health.js';

export function createApp(): FastifyInstance {
  const app = Fastify({ logger: true });
  app.register(healthRoute);
  return app;
}
