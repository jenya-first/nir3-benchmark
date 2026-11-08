import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { summarize, toCsv } from './stats.mjs';

export async function readRows(runDirectory) {
  return (await readFile(path.join(runDirectory, 'raw.jsonl'), 'utf8'))
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

// Recomputes summary.csv of one run from its raw measurements.
export async function summarizeRun(runDirectory) {
  const rows = await readRows(runDirectory);
  const summary = summarize(rows);
  await writeFile(path.join(runDirectory, 'summary.csv'), toCsv(summary));
  return { rows, summary };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runDirectory = process.argv[2];
  if (!runDirectory) throw new Error('Usage: npm run measure:summary -- <run directory>');
  const { rows, summary } = await summarizeRun(runDirectory);
  const failed = rows.filter((row) => row.error || row.errors?.length).length;
  console.log(
    `${summary.length} summary rows from ${rows.length} navigations (${failed} failed) in ${path.join(runDirectory, 'summary.csv')}`,
  );
}
