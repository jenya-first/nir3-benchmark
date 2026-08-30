import node from '@astrojs/node';
import react from '@astrojs/react';
import { defineConfig, envField } from 'astro/config';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const generatedAssetsDirectory = fileURLToPath(new URL('../../assets/generated/', import.meta.url));
const designAssetsDirectory = fileURLToPath(new URL('../../assets/design/', import.meta.url));

function benchmarkAssets() {
  return {
    name: 'nir3-benchmark-assets',
    apply: 'build',
    async generateBundle() {
      for (const fileName of (await readdir(generatedAssetsDirectory)).sort()) {
        this.emitFile({
          type: 'asset',
          fileName: `assets/${fileName}`,
          source: await readFile(new URL(fileName, new URL('../../assets/generated/', import.meta.url))),
        });
      }
      await emitDirectory(this, designAssetsDirectory, 'design');
    },
  };
}

async function emitDirectory(context, directory, outputDirectory) {
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const sourcePath = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, new URL(`file:///${directory.replaceAll('\\', '/')}/`));
    const outputPath = `${outputDirectory}/${entry.name}`;
    if (entry.isDirectory()) await emitDirectory(context, fileURLToPath(sourcePath), outputPath);
    else context.emitFile({ type: 'asset', fileName: outputPath, source: await readFile(sourcePath) });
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
        default: '1.0.0',
      }),
      API_TIMEOUT_MS: envField.number({
        context: 'server',
        access: 'secret',
        default: 3000,
      }),
    },
  },
});
