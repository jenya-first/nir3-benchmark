import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  allComposeFiles,
  browserCpuset,
  capture,
  composeFilesFor,
  createRunId,
  describeEnvironment,
  otherStacks,
  productionImages,
  resourceLayout,
  root,
  runnerImage,
  stacks,
} from './stack.mjs';
import { caches, profiles, seriesRoutes, settleMs } from './measure/series.mjs';
import { summarizeRun } from './measure/summarize.mjs';

// One measurement run: one stack and one series. See README "Measurements".
const usage =
  'Usage: npm run measure -- --target <app> --series b|islands|a ' +
  '[--routes a,b] [--profile desktop,mobile] [--cache cold,warm] [--runs 10] [--seed N] ' +
  '[--label name] [--no-switch] [--build]';
const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const list = (name, all) => {
  const value = option(name);
  const selected = value ? value.split(',') : all;
  const unknown = selected.filter((item) => !all.includes(item));
  if (unknown.length > 0) throw new Error(`Unknown --${name} ${unknown.join(', ')}. ${usage}`);
  return selected;
};

const target = option('target');
const series = option('series');
if (!stacks[target] || !series) throw new Error(usage);
const available = seriesRoutes(series, target);
const routes = list(
  'routes',
  available.map((route) => route.name),
).map((name) => available.find((route) => route.name === name));
const selectedProfiles = list('profile', Object.keys(profiles));
const selectedCaches = list('cache', caches);
const runs = Number(option('runs', '10'));
if (!Number.isInteger(runs) || runs < 1) throw new Error(`--runs must be a positive integer.`);
const seed = Number(option('seed', String(Date.now() % 2 ** 31)));
const label = option('label');
const origin = 'http://127.0.0.1:8080';

const sh = (command, args, options = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit', ...options });
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args[0]} exited with ${code}`)),
    );
  });

const described = await describeEnvironment();
const runId = createRunId(described.testedCommit, described.dirtyWorktree, label);
const artifactPath = `artifacts/measurements/${target}/${runId}`;
const output = path.join(root, artifactPath);
await mkdir(output, { recursive: true });

// The stack under test is the only frontend; other stacks are stopped.
if (!process.argv.includes('--no-switch')) {
  await sh('docker', ['compose', ...allComposeFiles(), 'stop', ...otherStacks(target)]);
  await sh('docker', [
    'compose',
    ...composeFilesFor(target),
    'up',
    '-d',
    '--wait',
    ...(process.argv.includes('--build') ? ['--build'] : []),
  ]);
}
const layout = resourceLayout(target);
try {
  capture('docker', ['image', 'inspect', runnerImage]);
} catch {
  await sh('docker', ['build', '-f', 'infra/acceptance.Dockerfile', '-t', runnerImage, '.']);
}

// Server warm-up: the first requests after a start include compilation and connection setup.
for (const route of routes)
  for (let attempt = 0; attempt < 3; attempt++) await (await fetch(origin + route.path)).text();

const cells = routes.flatMap((route) =>
  selectedProfiles.flatMap((profile) =>
    selectedCaches.flatMap((cache) => ({
      route: route.name,
      path: route.path,
      ready: route.ready,
      profile,
      cache,
    })),
  ),
);
const environment = {
  ...described,
  target,
  series,
  label: label ?? null,
  runId,
  runs,
  seed,
  routes: routes.map((route) => route.name),
  profiles: Object.fromEntries(selectedProfiles.map((name) => [name, profiles[name]])),
  caches: selectedCaches,
  protocol: {
    settleMs,
    readiness: Object.fromEntries(routes.map((route) => [route.name, route.ready])),
    order: 'All cells in random order within each repetition; seeded.',
    cold: 'New browser context and cleared HTTP cache for every navigation.',
    warm: 'Second navigation in the same context after one navigation to the page.',
    warmUp: 'Three server requests per route before the run.',
  },
  resourceLayout: layout,
  productionImages: productionImages(target),
  runnerImage: JSON.parse(capture('docker', ['image', 'inspect', runnerImage]))[0].Id,
  complete: false,
};
const persist = () =>
  writeFile(path.join(output, 'environment.json'), JSON.stringify(environment, null, 2));
await persist();
await writeFile(
  path.join(output, 'plan.json'),
  JSON.stringify({ target, series, origin, runs, seed, cells }, null, 2),
);
console.log(`${cells.length} cells × ${runs} runs → ${artifactPath}`);

const mount = (source, destination, readonly = false) => [
  '--mount',
  `type=bind,source=${source},target=${destination}${readonly ? ',readonly' : ''}`,
];
await sh('docker', [
  'run',
  '--rm',
  '--network',
  'host',
  '--ipc=host',
  '--cpuset-cpus',
  browserCpuset,
  ...mount(output, `/workspace/${artifactPath}`),
  // The current measurement code, so that the runner image does not need a rebuild.
  ...mount(path.join(root, 'tools/measure'), '/workspace/tools/measure', true),
  runnerImage,
  'node',
  'tools/measure/collect.mjs',
  `/workspace/${artifactPath}/plan.json`,
]);

const { rows } = await summarizeRun(output);
environment.browser = JSON.parse(await readFile(path.join(output, 'browser.json'), 'utf8'));
environment.navigations = rows.length;
environment.failedNavigations = rows.filter((row) => row.error || row.errors?.length).length;
environment.complete = true;
await persist();
console.log(
  `Done: ${rows.length} navigations, ${environment.failedNavigations} failed. Summary: ${artifactPath}/summary.csv`,
);
