import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// The benchmark makes no external requests; Next reads this after loading its config.
process.env.NEXT_TELEMETRY_DISABLED ??= '1';
const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const development = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: workspaceRoot,
  turbopack: { root: workspaceRoot },
  // Shared workspace packages export TypeScript sources.
  transpilePackages: ['@nir3/benchmark-shared', '@nir3/contracts'],
  // `*.dev.ts` route handlers serve local assets only under `next dev`.
  pageExtensions: development ? ['tsx', 'ts', 'dev.ts'] : ['tsx', 'ts'],
  // Same delivery as the other stacks: no compression, no image optimizer.
  compress: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  // Repository rules live in the root AGENTS.md; `next dev` must not add its own.
  agentRules: false,
  // Render metadata in the initial <head> for every client instead of streaming it.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      { source: '/benchmark/rendering/ssr', headers: [{ key: 'X-Render-Mode', value: 'ssr' }] },
      {
        source: '/benchmark/rendering/ssr-stream',
        headers: [{ key: 'X-Render-Mode', value: 'ssr-stream' }],
      },
    ];
  },
  async rewrites() {
    return development
      ? [{ source: '/api/:path*', destination: 'http://127.0.0.1:4100/:path*' }]
      : [];
  },
};

export default nextConfig;
