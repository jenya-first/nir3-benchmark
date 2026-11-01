import { readFile } from 'node:fs/promises';
import path from 'node:path';

const contentTypes: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

// Development replacement for the production asset service; production builds exclude it.
export async function serveDevelopmentAsset(directory: string, segments: string[]) {
  const root = path.resolve(process.cwd(), '../../assets', directory);
  const file = path.resolve(root, ...segments);
  if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
  try {
    return new Response(await readFile(file), {
      headers: {
        'Content-Type': contentTypes[path.extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
