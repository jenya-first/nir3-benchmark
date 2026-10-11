import node from '@astrojs/node';
import react from '@astrojs/react';
import { defineConfig, envField } from 'astro/config';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { assertFixtureIntegrity, fixtureData } from '@nir3/fixtures';

assertFixtureIntegrity(fixtureData, process.env.BENCH_DATASET_VERSION ?? '1.0.1');

const generatedAssetsDirectory = fileURLToPath(new URL('../../assets/generated/', import.meta.url));
const designAssetsDirectory = fileURLToPath(new URL('../../assets/design/', import.meta.url));

function benchmarkAssets() {
  return {
    name: 'nir3-benchmark-assets',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = decodeURIComponent((request.url ?? '').split('?')[0]);
        const asset = resolveDevelopmentAsset(pathname);
        if (!asset) return next();

        try {
          response.statusCode = 200;
          response.setHeader('Content-Type', contentType(pathname));
          response.setHeader('Cache-Control', 'no-store');
          response.end(await readFile(asset));
        } catch (error) {
          if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')
            return next();
          next(error);
        }
      });
    },
    async generateBundle() {
      for (const fileName of (await readdir(generatedAssetsDirectory)).sort()) {
        this.emitFile({
          type: 'asset',
          fileName: `assets/${fileName}`,
          source: await readFile(
            new URL(fileName, new URL('../../assets/generated/', import.meta.url)),
          ),
        });
      }
      await emitDirectory(this, designAssetsDirectory, 'design');
    },
  };
}

function resolveDevelopmentAsset(pathname) {
  const mappings = [
    ['/assets/', generatedAssetsDirectory],
    ['/design/', designAssetsDirectory],
  ];
  for (const [prefix, directory] of mappings) {
    if (!pathname.startsWith(prefix)) continue;
    const relativePath = pathname.slice(prefix.length);
    if (!relativePath || relativePath.includes('..') || relativePath.includes('\\')) return null;
    return new URL(relativePath, new URL(`file:///${directory.replaceAll('\\', '/')}/`));
  }
  return null;
}

function contentType(pathname) {
  if (pathname.endsWith('.svg')) return 'image/svg+xml; charset=utf-8';
  if (pathname.endsWith('.webp')) return 'image/webp';
  if (pathname.endsWith('.avif')) return 'image/avif';
  if (pathname.endsWith('.png')) return 'image/png';
  if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) return 'image/jpeg';
  return 'application/octet-stream';
}

async function emitDirectory(context, directory, outputDirectory) {
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const sourcePath = new URL(
      `${entry.name}${entry.isDirectory() ? '/' : ''}`,
      new URL(`file:///${directory.replaceAll('\\', '/')}/`),
    );
    const outputPath = `${outputDirectory}/${entry.name}`;
    if (entry.isDirectory()) await emitDirectory(context, fileURLToPath(sourcePath), outputPath);
    else
      context.emitFile({ type: 'asset', fileName: outputPath, source: await readFile(sourcePath) });
  }
}

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  vite: { plugins: [benchmarkAssets()] },
  trailingSlash: 'never',
  prefetch: false,
  env: {
    schema: {
      API_INTERNAL_ORIGIN: envField.string({
        context: 'server',
        access: 'secret',
        default: 'http://127.0.0.1:4100',
      }),
      PUBLIC_API_ORIGIN: envField.string({
        context: 'client',
        access: 'public',
        default: 'http://127.0.0.1:4100',
      }),
      PUBLIC_ASSET_ORIGIN: envField.string({
        context: 'client',
        access: 'public',
        default: 'http://127.0.0.1:4321',
      }),
      BENCH_DATASET_VERSION: envField.string({
        context: 'server',
        access: 'secret',
        default: '1.0.1',
      }),
      API_TIMEOUT_MS: envField.number({
        context: 'server',
        access: 'secret',
        default: 3000,
      }),
    },
  },
});
