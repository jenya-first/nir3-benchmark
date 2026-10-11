import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { computeAssetManifest } from '../packages/fixtures/src/asset-manifest.js';

const root = path.resolve(import.meta.dirname, '..');
const manifest = await computeAssetManifest(root, true);
await writeFile(path.join(root, 'assets/manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Asset manifest: ${manifest.assets.length} files, ${manifest.assetSha256}`);
