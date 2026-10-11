import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { FastifyInstance } from 'fastify';

export function installBenchmarkHooks(
  app: FastifyInstance,
  options: { datasetVersion: string; fixedDelayMs: number },
): void {
  app.decorateRequest('benchmarkStart', 0);
  app.decorateRequest('benchmarkAppliedDelayMs', 0);
  app.addHook('onRequest', async (request, reply) => {
    request.benchmarkStart = performance.now();
    reply.header('X-Request-ID', request.headers['x-request-id'] ?? randomUUID());
  });
  app.addHook('preHandler', async (request) => {
    if (request.url.startsWith('/v1/') && options.fixedDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.fixedDelayMs));
      request.benchmarkAppliedDelayMs = options.fixedDelayMs;
    }
  });
  app.addHook('onSend', async (request, reply, payload) => {
    if (request.url.startsWith('/v1/')) {
      const elapsed = Math.max(
        0,
        performance.now() - request.benchmarkStart - request.benchmarkAppliedDelayMs,
      );
      reply
        .header('X-Dataset-Version', options.datasetVersion)
        .header('Cache-Control', 'no-store')
        .header(
          'Server-Timing',
          `fixed-delay;dur=${request.benchmarkAppliedDelayMs}, handler;dur=${elapsed.toFixed(2)}`,
        );
    }
    return payload;
  });
}
declare module 'fastify' {
  interface FastifyRequest {
    benchmarkStart: number;
    benchmarkAppliedDelayMs: number;
  }
}
