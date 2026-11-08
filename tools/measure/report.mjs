import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from '../stack.mjs';
import { summarize, toCsv } from './stats.mjs';
import { readRows } from './summarize.mjs';

// Combines the latest run of every target for one series into one table.
const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const series = option('series');
const label = option('label');
const shown = option('metrics', 'ttfbMs,titleMs,lcpMs,readyMs,tbtMs,jsTransferBytes').split(',');
if (!series)
  throw new Error('Usage: npm run measure:report -- --series b|islands|a [--label name]');

const measurements = path.join(root, 'artifacts/measurements');
const targets = await readdir(measurements, { withFileTypes: true }).catch(() => []);
const runs = [];
for (const target of targets.filter((item) => item.isDirectory())) {
  const directories = (await readdir(path.join(measurements, target.name))).sort().reverse();
  for (const directory of directories) {
    const runDirectory = path.join(measurements, target.name, directory);
    const environment = await readFile(path.join(runDirectory, 'environment.json'), 'utf8')
      .then(JSON.parse)
      .catch(() => null);
    if (
      environment?.series === series &&
      (!label || environment.label === label) &&
      environment.complete
    ) {
      runs.push({ target: target.name, runId: directory, runDirectory });
      break;
    }
  }
}
if (runs.length === 0) throw new Error(`No complete ${series} runs found.`);

const summary = [];
for (const run of runs) summary.push(...summarize(await readRows(run.runDirectory)));
const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, '')
  .replace(/\.\d+Z$/, 'Z');
const file = path.join(measurements, `report-${series}-${stamp}.csv`);
await writeFile(file, toCsv(summary));

const format = (row) =>
  row?.median === null || row?.median === undefined
    ? '—'
    : `${Math.round(row.median)} (${Math.round(row.iqr)})`;
const cells = [...new Set(summary.map((row) => [row.route, row.profile, row.cache].join(' ')))];
for (const metric of shown) {
  console.log(`\n### ${metric}: median (IQR)\n`);
  console.log(`| cell | ${runs.map((run) => run.target).join(' | ')} |`);
  console.log(`| --- | ${runs.map(() => '---').join(' | ')} |`);
  for (const cell of cells)
    console.log(
      `| ${cell} | ${runs
        .map((run) =>
          format(
            summary.find(
              (row) =>
                row.target === run.target &&
                row.metric === metric &&
                [row.route, row.profile, row.cache].join(' ') === cell,
            ),
          ),
        )
        .join(' | ')} |`,
    );
}
console.log(`\nRuns: ${runs.map((run) => `${run.target}/${run.runId}`).join(', ')}\nCSV: ${file}`);
