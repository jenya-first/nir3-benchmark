import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export interface AssetRecord {
  path: string;
  sha256: string;
  bytes: number;
  mime: string;
  width?: number;
  height?: number;
  viewBox?: string;
}

const sha256 = (value: Buffer | string) => createHash('sha256').update(value).digest('hex');
const ordered = (left: string, right: string) => (left < right ? -1 : left > right ? 1 : 0);

async function pathsBelow(directory: string): Promise<string[]> {
  const result: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...(await pathsBelow(entryPath)));
    else if (entry.isFile()) result.push(entryPath);
  }
  return result;
}

function svgMetadata(xml: string): Pick<AssetRecord, 'width' | 'height' | 'viewBox'> {
  const tag = xml.match(/<svg\b[^>]*>/i)?.[0] ?? '';
  const attribute = (name: string) =>
    tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1];
  const dimension = (value?: string) => {
    const match = value?.match(/^\s*(\d+(?:\.\d+)?)(?:px)?\s*$/i);
    return match ? Number(match[1]) : undefined;
  };
  const width = dimension(attribute('width'));
  const height = dimension(attribute('height'));
  const viewBox = attribute('viewBox');
  return {
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
    ...(viewBox === undefined ? {} : { viewBox }),
  };
}

export async function computeAssetManifest(root: string, normalizeSvg = false) {
  const files = (
    await Promise.all([
      pathsBelow(path.join(root, 'assets/generated')),
      pathsBelow(path.join(root, 'assets/design')),
    ])
  )
    .flat()
    .sort((left, right) => ordered(left.replaceAll('\\', '/'), right.replaceAll('\\', '/')));
  const assets: AssetRecord[] = [];
  for (const file of files) {
    const relative = path.relative(path.join(root, 'assets'), file).replaceAll('\\', '/');
    const extension = path.extname(file).toLowerCase();
    if (extension !== '.webp' && extension !== '.svg')
      throw new Error(`Unsupported benchmark asset: ${relative}`);
    let bytes = await readFile(file);
    let dimensions: Pick<AssetRecord, 'width' | 'height' | 'viewBox'>;
    if (extension === '.svg') {
      const original = bytes.toString('utf8');
      const normalized = original.replace(/\r\n?/g, '\n');
      if (normalizeSvg && normalized !== original) {
        bytes = Buffer.from(normalized, 'utf8');
        await writeFile(file, bytes);
      } else if (!normalizeSvg && normalized !== original) {
        throw new Error(`SVG line endings are not LF: ${relative}`);
      }
      dimensions = svgMetadata(bytes.toString('utf8'));
    } else {
      const metadata = await sharp(bytes).metadata();
      if (!metadata.width || !metadata.height)
        throw new Error(`Missing raster dimensions: ${relative}`);
      dimensions = { width: metadata.width, height: metadata.height };
    }
    assets.push({
      path: relative.startsWith('generated/')
        ? `/assets/${relative.slice('generated/'.length)}`
        : `/${relative}`,
      sha256: sha256(bytes),
      bytes: bytes.byteLength,
      mime: extension === '.svg' ? 'image/svg+xml' : 'image/webp',
      ...dimensions,
    });
  }
  return { assetSha256: sha256(JSON.stringify(assets)), assets };
}
