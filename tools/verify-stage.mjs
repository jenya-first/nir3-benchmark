import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectBrowserEvidence } from './collect-acceptance-evidence.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
// Each target differs only in its production topology, target-specific checks and browser suite.
const targets = {
  astro: {
    composeFile: null,
    referenceRoute: '/benchmark/rendering/{ssg,ssr,csr}',
    playwrightConfig: null,
    comparesWithAstro: false,
    checks: [
      [
        'render-modes',
        'npm',
        ['run', 'verify:render-modes'],
        { ASTRO_ORIGIN: 'http://127.0.0.1:8080' },
      ],
      [
        'performance-smoke',
        'npm',
        ['run', 'performance:smoke'],
        { ASTRO_ORIGIN: 'http://127.0.0.1:8080' },
      ],
      ['streaming', 'node', ['tools/verify-streaming.mjs', '--target', 'astro']],
    ],
  },
  'react-vite': {
    composeFile: 'infra/compose.react-vite.yaml',
    referenceRoute: '/benchmark/rendering/csr',
    playwrightConfig: 'apps/react-vite/playwright.config.ts',
    comparesWithAstro: true,
    checks: [
      ['csr-http', 'node', ['tools/verify-react-csr.mjs']],
      ['client-boundary', 'node', ['tools/verify-react-client.mjs']],
    ],
  },
  next: {
    composeFile: 'infra/compose.next.yaml',
    referenceRoute: '/benchmark/rendering/{ssg,ssr,csr}',
    playwrightConfig: 'apps/next/playwright.config.ts',
    comparesWithAstro: true,
    checks: [
      ['next-http', 'node', ['tools/verify-server-http.mjs', '--target', 'next']],
      ['streaming', 'node', ['tools/verify-streaming.mjs', '--target', 'next']],
    ],
  },
  sveltekit: {
    composeFile: 'infra/compose.sveltekit.yaml',
    referenceRoute: '/benchmark/rendering/{ssg,ssr,csr}',
    playwrightConfig: 'apps/sveltekit/playwright.config.ts',
    comparesWithAstro: true,
    checks: [
      ['sveltekit-http', 'node', ['tools/verify-server-http.mjs', '--target', 'sveltekit']],
      ['streaming', 'node', ['tools/verify-streaming.mjs', '--target', 'sveltekit']],
    ],
  },
  nuxt: {
    composeFile: 'infra/compose.nuxt.yaml',
    referenceRoute: '/benchmark/rendering/{ssg,ssr,csr}',
    playwrightConfig: 'apps/nuxt/playwright.config.ts',
    comparesWithAstro: true,
    checks: [['nuxt-http', 'node', ['tools/verify-server-http.mjs', '--target', 'nuxt']]],
  },
};
const targetIndex = process.argv.indexOf('--target');
const app = targetIndex === -1 ? undefined : process.argv[targetIndex + 1];
const target = targets[app];
if (!target) throw new Error(`Use --target ${Object.keys(targets).join('|')}.`);
if (target.comparesWithAstro && process.argv.includes('--update-visual'))
  throw new Error(`${app} acceptance must use the shared Astro visual references.`);
const capture = (command, args) =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const testedCommit = capture('git', ['rev-parse', 'HEAD']).trim();
const dirtyWorktree = capture('git', ['status', '--porcelain']).trim().length > 0;
// Timestamp first, so lexical order of run directories is chronological.
const runId = `${new Date()
  .toISOString()
  .replace(/[-:]/g, '')
  .replace(/\.\d+Z$/, 'Z')}-${testedCommit.slice(0, 7)}${dirtyWorktree ? '-dirty' : ''}`;
const acceptanceRoot = 'artifacts/acceptance';
const artifactPath = `${acceptanceRoot}/${app}/${runId}`;
const output = path.resolve(root, artifactPath);
const composeFiles = [
  '-f',
  'infra/compose.yaml',
  ...(target.composeFile ? ['-f', target.composeFile] : []),
];
// One runner image serves every target; it contains the whole workspace.
const runnerImage = 'nir3-acceptance:latest';
// The browser runs on CPUs that the production services do not use (see infra/compose.yaml).
const browserCpuset = process.env.BENCH_BROWSER_CPUSET ?? '4-7';
await mkdir(output, { recursive: true });
await mkdir(path.join(root, 'test-results'), { recursive: true });
await mkdir(path.join(root, 'tests/__snapshots__'), { recursive: true });
const checks = [];
const sha = (value) => createHash('sha256').update(value).digest('hex');
const optionalCapture = (command, args) => {
  try {
    return capture(command, args).trim();
  } catch {
    return null;
  }
};
const environment = {
  app,
  runId,
  referenceRoute: target.referenceRoute,
  testedCommit,
  dirtyWorktree,
  node: process.version,
  npm: capture(
    process.platform === 'win32' ? 'cmd.exe' : 'npm',
    process.platform === 'win32' ? ['/d', '/s', '/c', 'npm.cmd --version'] : ['--version'],
  ).trim(),
  baseline: JSON.parse(await readFile('packages/fixtures/data/manifest.json', 'utf8')),
  assetManifestSha256: JSON.parse(await readFile('assets/manifest.json', 'utf8')).assetSha256,
  lockSha256: sha(await readFile('package-lock.json')),
  frameworkDependencies: {
    astro: JSON.parse(await readFile('apps/astro/package.json', 'utf8')).dependencies,
    api: JSON.parse(await readFile('apps/benchmark-api/package.json', 'utf8')).dependencies,
    'react-vite': JSON.parse(await readFile('apps/react-vite/package.json', 'utf8')).dependencies,
    next: JSON.parse(await readFile('apps/next/package.json', 'utf8')).dependencies,
    // The SvelteKit build bundles all of its packages, so they are development dependencies.
    sveltekit: JSON.parse(await readFile('apps/sveltekit/package.json', 'utf8')).devDependencies,
    nuxt: JSON.parse(await readFile('apps/nuxt/package.json', 'utf8')).dependencies,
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
  sourceHashScope:
    'Sorted git tracked/untracked paths and file bytes; excludes Markdown/docs and gitignored outputs; deleted tracked files contribute their path only.',
  browserProfile: {
    playwright: '1.55.1',
    chromium: '140.0.7339.186',
    dpr: 1,
    locale: 'ru-RU',
    timezone: 'Europe/Moscow',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    desktop: [1440, 900],
    mobile: [390, 844],
    capture: 'fullPage',
    maxDiffPixelRatio: 0.005,
  },
  limitations: [
    'No OS-level egress enforcement; browser checks are passive origin/resource checks, and server API calls have an origin guard.',
    ...(dirtyWorktree
      ? [
          'The tested HEAD has uncommitted changes; the source hash identifies the actual worktree, not a new immutable reference tag.',
        ]
      : []),
    'Canonical gallery/variant images are identical by the owner-approved F-04 exception.',
  ],
};

async function persist() {
  await writeFile(path.join(output, 'checks.json'), JSON.stringify(checks, null, 2));
  await writeFile(path.join(output, 'environment.json'), JSON.stringify(environment, null, 2));
}
async function run(name, command, args, extraEnv = {}) {
  console.log(`\n${name}: ${command} ${args.join(' ')}`);
  const started = Date.now();
  const actualCommand = command === 'npm' && process.platform === 'win32' ? 'cmd.exe' : command;
  const actualArgs =
    command === 'npm' && process.platform === 'win32'
      ? ['/d', '/s', '/c', `npm.cmd ${args.join(' ')}`]
      : args;
  let log = '';
  const exitCode = await new Promise((resolve, reject) => {
    const child = spawn(actualCommand, actualArgs, {
      cwd: root,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (chunk) => {
        log += chunk.toString();
        process.stdout.write(chunk);
      });
    child.on('error', reject);
    child.on('close', resolve);
  });
  await writeFile(path.join(output, `${name}.log`), log);
  checks.push({
    name,
    status: exitCode === 0 ? 'passed' : 'failed',
    command: [command, ...args],
    exitCode,
    durationMs: Date.now() - started,
  });
  await persist();
  if (exitCode !== 0) throw new Error(`${name} failed with exit code ${exitCode}`);
}

const expectedChecks = [
  'contracts',
  'fixtures',
  'typecheck',
  'unit-contract',
  'production-build',
  'compose',
  ...target.checks.map(([name]) => name),
  ...(target.comparesWithAstro ? ['astro-reference'] : []),
  'linux-runner-build',
  'linux-host-network',
  'linux-browser',
  'diff-check',
];
try {
  const contractHash = sha(await readFile('packages/contracts/src/generated.ts'));
  await run('contracts', 'npm', ['run', 'contracts:generate']);
  if (sha(await readFile('packages/contracts/src/generated.ts')) !== contractHash)
    throw new Error(
      'Generated contracts changed during acceptance; review the generated file and rerun.',
    );
  await run('fixtures', 'npm', ['run', 'fixtures:validate']);
  await run('typecheck', 'npm', ['run', 'typecheck']);
  await run('unit-contract', 'npm', ['test']);
  await run('production-build', 'npm', ['run', 'build']);
  await run('stop-other-app', 'docker', [
    'compose',
    '-f',
    'infra/compose.yaml',
    ...Object.values(targets).flatMap((item) => (item.composeFile ? ['-f', item.composeFile] : [])),
    'stop',
    ...Object.keys(targets).filter((name) => name !== app),
  ]);
  await run('compose', 'docker', ['compose', ...composeFiles, 'up', '-d', '--build', '--wait']);
  // Every running service must have its CPU set and memory limit; containers created before the
  // limits existed would silently share CPUs with the browser.
  environment.resourceLayout = capture('docker', ['compose', ...composeFiles, 'ps', '-q'])
    .trim()
    .split(/\r?\n/)
    .map((id) => {
      const value = JSON.parse(capture('docker', ['inspect', id]))[0];
      return {
        service: value.Config.Labels['com.docker.compose.service'],
        cpuset: value.HostConfig.CpusetCpus,
        memoryBytes: value.HostConfig.Memory,
      };
    })
    .sort((left, right) => left.service.localeCompare(right.service));
  environment.resourceLayout.push({ service: 'browser', cpuset: browserCpuset, memoryBytes: 0 });
  const unlimited = environment.resourceLayout.filter(
    (item) => item.service !== 'browser' && (!item.cpuset || !item.memoryBytes),
  );
  if (unlimited.length > 0)
    throw new Error(
      `Services without CPU set or memory limit: ${unlimited.map((item) => item.service).join(', ')}`,
    );
  const images = [
    `nir3-benchmark-${app}:latest`,
    'nir3-benchmark-benchmark-api:latest',
    'nir3-benchmark-asset-server:latest',
    'nginx:1.27.5-alpine',
  ];
  environment.productionImages = images.map((image) => {
    const value = JSON.parse(capture('docker', ['image', 'inspect', image]))[0];
    return {
      image,
      id: value.Id,
      repoDigests: value.RepoDigests,
      platform: `${value.Os}/${value.Architecture}`,
    };
  });
  for (const [name, command, args, extraEnv = {}] of target.checks)
    await run(name, command, args, { ...extraEnv, ACCEPTANCE_DIR: output });
  if (target.comparesWithAstro) {
    const astroRuns = path.join(root, acceptanceRoot, 'astro');
    const readRun = async (runDirectory, file) =>
      JSON.parse(await readFile(path.join(astroRuns, runDirectory, file), 'utf8'));
    let referenceRun;
    const runDirectories = await readdir(astroRuns, { withFileTypes: true }).catch(() => []);
    for (const entry of runDirectories
      .filter((item) => item.isDirectory())
      .map((item) => item.name)
      .sort()
      .reverse()) {
      try {
        const referenceEnvironment = await readRun(entry, 'environment.json');
        const referenceChecks = await readRun(entry, 'checks.json');
        if (
          !referenceEnvironment.failure &&
          referenceChecks.every((check) => check.status === 'passed') &&
          referenceEnvironment.lockSha256 === environment.lockSha256 &&
          JSON.stringify(referenceEnvironment.baseline) === JSON.stringify(environment.baseline) &&
          referenceEnvironment.assetManifestSha256 === environment.assetManifestSha256
        ) {
          referenceRun = { runId: entry, environment: referenceEnvironment };
          break;
        }
      } catch {
        /* Incomplete runs have no evidence to compare against. */
      }
    }
    if (!referenceRun)
      throw new Error(
        `Run a passing Astro acceptance with the same lockfile/data/assets before ${app} acceptance.`,
      );
    const reference = await readRun(referenceRun.runId, 'business-dom-parity.json');
    environment.astroReference = {
      runId: referenceRun.runId,
      testedCommit: referenceRun.environment.testedCommit,
      sourceSha256: referenceRun.environment.sourceSha256,
      lockSha256: referenceRun.environment.lockSha256,
    };
    checks.push({
      name: 'astro-reference',
      status: 'passed',
      command: ['npm', 'run', 'verify:stage', '--', '--target', 'astro'],
      exitCode: 0,
    });
    await persist();
    await writeFile(
      path.join(output, 'astro-business-dom-reference.json'),
      JSON.stringify(reference, null, 2),
    );
  }
  await run('linux-runner-build', 'docker', [
    'build',
    '-f',
    'infra/acceptance.Dockerfile',
    '-t',
    runnerImage,
    '.',
  ]);
  await run('linux-host-network', 'docker', [
    'run',
    '--rm',
    '--network',
    'host',
    runnerImage,
    'node',
    '-e',
    "fetch('http://127.0.0.1:8080/healthz').then(r=>{if(!r.ok)process.exit(1);console.log(r.status)}).catch(e=>{console.error(e.message);process.exit(1)})",
  ]);
  environment.linuxRunner = JSON.parse(
    capture('docker', [
      'run',
      '--rm',
      runnerImage,
      'node',
      '-e',
      "console.log(JSON.stringify({platform:process.platform,arch:process.arch,node:process.version,os:require('node:fs').readFileSync('/etc/os-release','utf8')}))",
    ]),
  );
  environment.linuxRunner.imageId = JSON.parse(
    capture('docker', ['image', 'inspect', runnerImage]),
  )[0].Id;
  const container = [
    'run',
    '--rm',
    '--network',
    'host',
    '--ipc=host',
    '--cpuset-cpus',
    browserCpuset,
    '--mount',
    `type=bind,source=${output},target=/workspace/${artifactPath}`,
    '--mount',
    `type=bind,source=${path.join(root, 'test-results')},target=/workspace/test-results`,
    '--mount',
    `type=bind,source=${path.join(root, 'tests/__snapshots__')},target=/workspace/tests/__snapshots__`,
    '-e',
    `ACCEPTANCE_DIR=/workspace/${artifactPath}`,
    ...(target.comparesWithAstro
      ? [
          '-e',
          `BENCHMARK_REFERENCE_DOM=/workspace/${artifactPath}/astro-business-dom-reference.json`,
        ]
      : []),
    runnerImage,
  ];
  if (process.argv.includes('--update-visual'))
    await run('visual-generation', 'docker', [
      ...container,
      'npx',
      'playwright',
      'test',
      'tests/visual',
      '--update-snapshots',
    ]);
  await run('linux-browser', 'docker', [
    ...container,
    'npx',
    'playwright',
    'test',
    ...(target.playwrightConfig ? ['--config', target.playwrightConfig] : []),
  ]);
  await run('diff-check', 'git', ['diff', '--check']);
} catch (error) {
  environment.failure = error.message;
  process.exitCode = 1;
} finally {
  for (const name of expectedChecks)
    if (!checks.some((check) => check.name === name))
      checks.push({ name, status: 'not run', command: null, exitCode: null });
  try {
    await writeFile(
      path.join(output, 'api-requests.log'),
      capture('docker', ['compose', ...composeFiles, 'logs', '--no-log-prefix', 'benchmark-api']),
    );
    await writeFile(
      path.join(output, 'server-requests.log'),
      capture('docker', ['compose', ...composeFiles, 'logs', '--no-log-prefix', app]),
    );
  } catch {
    /* Docker may be unavailable; corresponding gates remain not run. */
  }
  const files = capture('git', ['ls-files', '--cached', '--others', '--exclude-standard'])
    .trim()
    .split(/\r?\n/)
    .sort();
  const source = createHash('sha256');
  for (const file of files) {
    if (file.endsWith('.md') || file.startsWith('docs/')) continue;
    try {
      source.update(file + '\0');
      source.update(await readFile(file));
    } catch {
      /* Deleted tracked modules are represented by their path only. */
    }
  }
  environment.sourceSha256 = source.digest('hex');
  try {
    const browserChecks = await collectBrowserEvidence(root, output, app);
    checks.push(...browserChecks);
    if (
      checks.some((check) => check.name === 'linux-browser' && check.status === 'passed') &&
      (browserChecks.length === 0 || browserChecks.some((check) => check.status !== 'passed'))
    ) {
      environment.failure = 'The browser evidence does not cover every required check.';
      process.exitCode = 1;
    }
  } catch (error) {
    checks.push({
      name: 'browser-evidence',
      status: 'failed',
      command: null,
      exitCode: null,
      error: error.message,
    });
    process.exitCode = 1;
  }
  await persist();
  const browserReport = await readFile(path.join(output, 'playwright-results.json'), 'utf8')
    .then(JSON.parse)
    .catch(() => null);
  const summary =
    [
      `# ${app} acceptance: ${process.exitCode ? 'FAIL / incomplete' : 'PASS'}`,
      '',
      `- Run: \`${runId}\``,
      `- Tested HEAD: \`${environment.testedCommit}\`; dirty worktree: ${environment.dirtyWorktree}`,
      `- Source SHA-256: \`${environment.sourceSha256}\``,
      ...(environment.astroReference
        ? [`- Astro reference run: \`${environment.astroReference.runId}\``]
        : []),
      ...(browserReport ? [`- Browser results: \`${JSON.stringify(browserReport.stats)}\``] : []),
      '',
      '## Checks',
      '',
      ...checks.map(
        (check) =>
          `- ${check.status.toUpperCase()}: ${check.name} (exit ${check.exitCode ?? 'n/a'})`,
      ),
      '',
      '## Limitations',
      '',
      ...environment.limitations.map((limitation) => `- ${limitation}`),
      ...(environment.failure ? ['', '## Failure', '', environment.failure] : []),
    ].join('\n') + '\n';
  await writeFile(path.join(output, 'summary.md'), summary);
  console.log(summary);
}
