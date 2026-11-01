import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import type { FastifyInstance, FastifyReply } from 'fastify';

const maxDelayMs = 10_000;
const invalidDelay = (reply: FastifyReply) =>
  reply.code(400).send({
    code: 'INVALID_QUERY',
    message: `delay must be an integer from 0 to ${maxDelayMs}`,
  });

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
  app.addHook('preHandler', async (request, reply) => {
    if (!request.url.startsWith('/v1/')) return;
    // An optional `delay` query parameter overrides the configured delay for this request.
    const override = new URL(request.url, 'http://api.local').searchParams.get('delay');
    if (override !== null && !/^\d{1,5}$/.test(override)) return invalidDelay(reply);
    const delayMs = override === null ? options.fixedDelayMs : Number(override);
    if (delayMs > maxDelayMs) return invalidDelay(reply);
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      request.benchmarkAppliedDelayMs = delayMs;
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
