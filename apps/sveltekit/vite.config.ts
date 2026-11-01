import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type Plugin } from 'vite';

// Development replacement for the production asset service; production builds exclude it.
function localAssets(): Plugin {
  const roots = [
    ['/assets/', path.resolve(fileURLToPath(new URL('../../assets/generated/', import.meta.url)))],
    ['/design/', path.resolve(fileURLToPath(new URL('../../assets/design/', import.meta.url)))],
  ] as const;
  const contentTypes: Record<string, string> = {
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
  };
  return {
    name: 'nir3-local-assets',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        let pathname: string;
        try {
          pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://dev').pathname);
        } catch {
          response.statusCode = 400;
          response.end();
          return;
        }
        const mapping = roots.find(([prefix]) => pathname.startsWith(prefix));
        if (!mapping) return next();
        const [prefix, directory] = mapping;
        const file = path.resolve(directory, pathname.slice(prefix.length));
        if (!file.startsWith(directory + path.sep)) {
          response.statusCode = 404;
          response.end();
          return;
        }
        try {
          const content = await readFile(file);
          response.setHeader(
            'Content-Type',
            contentTypes[path.extname(file)] ?? 'application/octet-stream',
          );
          response.setHeader('Cache-Control', 'no-store');
          response.end(content);
        } catch {
          response.statusCode = 404;
          response.end();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    sveltekit({
      // Same delivery as the other stacks: the reverse proxy serves uncompressed responses.
      adapter: adapter({ precompress: false }),
      // No background version polling during measurements.
      version: { pollInterval: 0 },
      // Prerender exactly the routes that opt in, without crawling links and shared images.
      prerender: { crawl: false },
    }),
    localAssets(),
  ],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4100',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
