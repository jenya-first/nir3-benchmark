export interface ApiConfig {
  host: string;
  port: number;
  datasetVersion: string;
  fixedDelayMs: number;
  jitterMs: number;
  cacheMode: 'none';
  allowedOrigins: string[];
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const port = Number(env.PORT ?? 4100);
  const fixedDelayMs = Number(env.BENCH_FIXED_DELAY_MS ?? 150);
  const jitterMs = Number(env.BENCH_JITTER_MS ?? 0);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  if (!Number.isInteger(fixedDelayMs) || fixedDelayMs < 0)
    throw new Error('BENCH_FIXED_DELAY_MS must be a non-negative integer');
  if (!Number.isInteger(jitterMs) || jitterMs < 0)
    throw new Error('BENCH_JITTER_MS must be a non-negative integer');
  if ((env.BENCH_CACHE_MODE ?? 'none') !== 'none')
    throw new Error('Only BENCH_CACHE_MODE=none is supported');

  return {
    host: env.HOST ?? '0.0.0.0',
    port,
    datasetVersion: env.BENCH_DATASET_VERSION ?? '1.0.0',
    fixedDelayMs,
    jitterMs,
    cacheMode: 'none',
    allowedOrigins: (
      env.BENCH_ALLOWED_ORIGINS ?? 'http://astro.benchmark.local,http://localhost:4321'
    )
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  };
}
