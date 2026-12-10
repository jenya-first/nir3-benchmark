import { spawn, execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const config = JSON.parse(await readFile(new URL('experiment.json', import.meta.url), 'utf8'));
const phase = process.argv[2];
if (!['aa', 'main', 'repeat'].includes(phase)) throw new Error('Use aa, main or repeat.');

const aa = phase === 'aa';
const label = 'pr4-' + phase;
const output = path.join(root, 'artifacts/measurements', config.target);
const previous = new Set(await readdir(output).catch((error) => {
  if (error.code === 'ENOENT') return [];
  throw error;
}));
const args = [
  'tools/measure.mjs', '--target', config.target, '--series', config.series,
  '--routes', aa ? 'ssr,ssr' : config.routes,
  '--profile', aa ? 'mobile' : config.profiles,
  '--cache', config.cache,
  '--runs', String(aa ? config.aaPairs : config.repetitions),
  '--seed', String(config.seed + (phase === 'repeat' ? 1 : 0)),
  '--label', label,
];
const samples = [];
function sample() {
  try {
    const ids = execFileSync('docker', ['ps', '-q', '--filter', 'ancestor=nir3-acceptance:latest'],
      { encoding: 'utf8', windowsHide: true }).trim().split(/\s+/).filter(Boolean);
    if (!ids.length) return;
    const readings = execFileSync('docker', ['stats', '--no-stream', '--format', '{{json .}}', ...ids],
      { encoding: 'utf8', windowsHide: true }).trim().split(/\r?\n/).map(JSON.parse);
    samples.push({ time: new Date().toISOString(), readings });
  } catch (error) {
    samples.push({ time: new Date().toISOString(), error: error.message.split('\n')[0] });
  }
}
const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });
const timer = setInterval(sample, 5000);
let code;
try {
  code = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
} finally {
  clearInterval(timer);
}
const runs = (await readdir(output)).filter((name) => !previous.has(name) && name.endsWith('-' + label));
if (runs.length === 1) {
  const directory = path.join(output, runs[0]);
  await writeFile(path.join(directory, 'resource-samples.json'), JSON.stringify(samples, null, 2));
  await writeFile(path.join(directory, 'experiment.json'), JSON.stringify({ ...config, phase }, null, 2));
  if (code === 0) {
    execFileSync(process.execPath, [fileURLToPath(new URL('analyze.mjs', import.meta.url)), phase, directory],
      { cwd: root, stdio: 'inherit' });
  }
}
if (code !== 0 || runs.length !== 1) process.exitCode = 1;
