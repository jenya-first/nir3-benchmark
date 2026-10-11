import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'vite';

const output = process.env.ACCEPTANCE_DIR ?? 'artifacts/react-vite';
await mkdir(output, { recursive: true });
const modules = [];
await build({
  root: 'apps/react-vite',
  configFile: path.resolve('apps/react-vite/vite.config.ts'),
  plugins: [
    {
      name: 'acceptance-client-boundary',
      generateBundle() {
        for (const id of this.getModuleIds()) {
          const normalized = id.replaceAll('\\', '/');
          assert.doesNotMatch(
            normalized,
            /\/packages\/fixtures\/|\/apps\/astro\/|\/apps\/benchmark-api\//,
            `Server/framework-specific import: ${id}`,
          );
          modules.push(normalized.replace(process.cwd().replaceAll('\\', '/'), '[workspace]'));
        }
      },
    },
  ],
});
const changed = execFileSync(
  'git',
  [
    'diff',
    'HEAD',
    '--name-only',
    '--',
    'packages/styles',
    'packages/fixtures/data',
    'assets',
    'tests/__snapshots__',
  ],
  { encoding: 'utf8' },
).trim();
assert.equal(
  changed,
  '',
  'Dataset, assets, styles and visual references must retain the committed baseline.',
);
const css = [];
for (const file of (await readdir('packages/styles/src'))
  .filter((file) => file.endsWith('.css'))
  .sort()) {
  const bytes = await readFile(path.join('packages/styles/src', file));
  css.push({
    file: `packages/styles/src/${file}`,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  });
}
assert.ok(modules.some((id) => id.includes('/packages/benchmark-shared/')));
await writeFile(
  path.join(output, 'client-boundary.json'),
  JSON.stringify(
    {
      modules: modules.sort(),
      sharedCss: css,
      unchangedBaseline: true,
      packageManifests: {
        root: JSON.parse(await readFile('package.json', 'utf8')),
        astro: JSON.parse(await readFile('apps/astro/package.json', 'utf8')),
        reactVite: JSON.parse(await readFile('apps/react-vite/package.json', 'utf8')),
      },
      implementation: {
        rendering: 'CSR only',
        entry: 'createRoot + declarative BrowserRouter',
        productionServer: 'Nginx static dist',
        referenceRoute: '/benchmark/rendering/csr',
        referenceComponent: 'Local port of Astro B ShowcaseModeApp',
        fixturesInClient: false,
        ssr: false,
        ssg: false,
        express: false,
      },
    },
    null,
    2,
  ),
);
console.log(`Client boundary PASS: ${modules.length} modules; baseline unchanged.`);
