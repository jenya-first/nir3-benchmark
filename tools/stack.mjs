import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Production stacks, their environment record and resource layout, shared by acceptance and
// measurements.
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const stacks = {
  astro: { composeFile: null },
  'react-vite': { composeFile: 'infra/compose.react-vite.yaml' },
  next: { composeFile: 'infra/compose.next.yaml' },
  sveltekit: { composeFile: 'infra/compose.sveltekit.yaml' },
  nuxt: { composeFile: 'infra/compose.nuxt.yaml' },
};

// One runner image serves every target; it contains the whole workspace.
export const runnerImage = 'nir3-acceptance:latest';
// The browser runs on CPUs that the production services do not use (see infra/compose.yaml).
export const browserCpuset = process.env.BENCH_BROWSER_CPUSET ?? '4-7';

export const capture = (command, args) =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const optionalCapture = (command, args) => {
  try {
    return capture(command, args).trim();
  } catch {
    return null;
  }
};
const sha = (value) => createHash('sha256').update(value).digest('hex');

export const composeFilesFor = (app) => [
  '-f',
  'infra/compose.yaml',
  ...(stacks[app].composeFile ? ['-f', stacks[app].composeFile] : []),
];
export const allComposeFiles = () => [
  '-f',
  'infra/compose.yaml',
  ...Object.values(stacks).flatMap((item) => (item.composeFile ? ['-f', item.composeFile] : [])),
];
export const otherStacks = (app) => Object.keys(stacks).filter((name) => name !== app);

// Timestamp first, so lexical order of run directories is chronological.
export function createRunId(testedCommit, dirtyWorktree, label) {
  const time = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  return `${time}-${testedCommit.slice(0, 7)}${dirtyWorktree ? '-dirty' : ''}${label ? `-${label}` : ''}`;
}

export async function describeEnvironment() {
  const read = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
  return {
    testedCommit: capture('git', ['rev-parse', 'HEAD']).trim(),
    dirtyWorktree: capture('git', ['status', '--porcelain']).trim().length > 0,
    node: process.version,
    npm: capture(
      process.platform === 'win32' ? 'cmd.exe' : 'npm',
      process.platform === 'win32' ? ['/d', '/s', '/c', 'npm.cmd --version'] : ['--version'],
    ).trim(),
    baseline: await read('packages/fixtures/data/manifest.json'),
    assetManifestSha256: (await read('assets/manifest.json')).assetSha256,
    lockSha256: sha(await readFile(path.join(root, 'package-lock.json'))),
    frameworkDependencies: {
      astro: (await read('apps/astro/package.json')).dependencies,
      api: (await read('apps/benchmark-api/package.json')).dependencies,
      'react-vite': (await read('apps/react-vite/package.json')).dependencies,
      next: (await read('apps/next/package.json')).dependencies,
      // The SvelteKit build bundles all of its packages, so they are development dependencies.
      sveltekit: (await read('apps/sveltekit/package.json')).devDependencies,
      nuxt: (await read('apps/nuxt/package.json')).dependencies,
    },
    host: {
      platform: `${os.platform()} ${os.release()}`,
      cpu: os.cpus()[0]?.model.trim(),
      logicalCpus: os.cpus().length,
      memoryBytes: os.totalmem(),
    },
    docker: {
      vm: JSON.parse(
        optionalCapture('docker', [
          'info',
          '--format',
          '{"cpus":{{.NCPU}},"memoryBytes":{{.MemTotal}},"os":"{{.OperatingSystem}}","kernel":"{{.KernelVersion}}"}',
        ]) ?? 'null',
      ),
      engine: optionalCapture('docker', ['version', '--format', '{{.Server.Version}}']),
      compose: optionalCapture('docker', ['compose', 'version', '--short']),
    },
  };
}

// Every running service must have its CPU set and memory limit; containers created before the
// limits existed would silently share CPUs with the browser.
export function resourceLayout(app) {
  const layout = capture('docker', ['compose', ...composeFilesFor(app), 'ps', '-q'])
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((id) => {
      const value = JSON.parse(capture('docker', ['inspect', id]))[0];
      return {
        service: value.Config.Labels['com.docker.compose.service'],
        cpuset: value.HostConfig.CpusetCpus,
        memoryBytes: value.HostConfig.Memory,
      };
    })
    .sort((left, right) => left.service.localeCompare(right.service));
  const unlimited = layout.filter((item) => !item.cpuset || !item.memoryBytes);
  if (unlimited.length > 0)
    throw new Error(
      `Services without CPU set or memory limit: ${unlimited.map((item) => item.service).join(', ')}`,
    );
  return [...layout, { service: 'browser', cpuset: browserCpuset, memoryBytes: 0 }];
}

export function productionImages(app) {
  return [
    `nir3-benchmark-${app}:latest`,
    'nir3-benchmark-benchmark-api:latest',
    'nir3-benchmark-asset-server:latest',
    'nginx:1.27.5-alpine',
  ].map((image) => {
    const value = JSON.parse(capture('docker', ['image', 'inspect', image]))[0];
    return {
      image,
      id: value.Id,
      repoDigests: value.RepoDigests,
      platform: `${value.Os}/${value.Architecture}`,
    };
  });
}
