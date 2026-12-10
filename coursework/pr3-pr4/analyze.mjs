import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readRows } from '../../tools/measure/summarize.mjs';
import { describe } from '../../tools/measure/stats.mjs';

const [phase, directory] = process.argv.slice(2);
if (!phase || !directory) throw new Error('Usage: node analyze.mjs <aa|main|repeat> <run directory>');
const rows = await readRows(directory);
const environment = JSON.parse(await readFile(path.join(directory, 'environment.json'), 'utf8'));
const samples = JSON.parse(await readFile(path.join(directory, 'resource-samples.json'), 'utf8'));
const cpu = samples.flatMap(({ readings = [] }) => readings.map((r) => Number.parseFloat(r.CPUPerc))).filter(Number.isFinite);
const values = rows.map((row, index) => ({ index: index + 1, ...row }))
  .filter((row) => !row.error && !row.errors?.length && Number.isFinite(row.titleMs));
const groups = Map.groupBy(values, (row) => [row.route, row.profile].join('/'));
const blocks = Map.groupBy(values.filter((row) => row.profile === 'mobile'), (row) => row.run);
const differences = [];
for (const [run, block] of blocks) {
  if (phase === 'aa') {
    if (block.length !== 2) continue;
    // Randomize the assignment of the first observation to A or B in each pair.
    const flip = ((Math.imul(run ^ environment.seed, 0x45d9f3b) >>> 26) & 1) === 1;
    differences.push((block[1].titleMs - block[0].titleMs) * (flip ? -1 : 1));
  } else {
    const ssr = block.find((row) => row.route === 'ssr');
    const csr = block.find((row) => row.route === 'csr');
    if (ssr && csr) differences.push(csr.titleMs - ssr.titleMs);
  }
}

function binomialLowerTail(n, k) {
  let sum = 0;
  let term = 2 ** -n;
  for (let i = 0; i <= k; i++) {
    sum += term;
    term *= (n - i) / (i + 1);
  }
  return sum;
}

const sorted = differences.toSorted((a, b) => a - b);
const positive = differences.filter((value) => value > 0).length;
const negative = differences.filter((value) => value < 0).length;
const signP = binomialLowerTail(positive + negative, negative);
let bounds = null;
for (let trim = 0; trim < sorted.length / 2; trim++) {
  if (2 * binomialLowerTail(sorted.length, trim) > 0.05) break;
  bounds = [sorted[trim], sorted[sorted.length - 1 - trim]];
}
const summary = Object.fromEntries([...groups].map(([group, entries]) => [group,
  Object.fromEntries(['titleMs', 'readyMs', 'visibleToReadyMs', 'ttfbMs', 'fcpMs', 'lcpMs']
    .map((metric) => [metric, describe(entries.map((entry) => entry[metric]))])),
]));
const driftMs = Object.fromEntries([...groups].map(([group, entries]) => {
  const midpoint = Math.floor(environment.runs / 2);
  const first = describe(entries.filter((row) => row.run <= midpoint).map((row) => row.titleMs)).median;
  const last = describe(entries.filter((row) => row.run > midpoint).map((row) => row.titleMs)).median;
  return [group, first === null || last === null ? null : last - first];
}));
const result = {
  runId: environment.runId,
  valid: values.length,
  total: rows.length,
  summary,
  driftMs,
  comparison: {
    differences, medianMs: describe(differences).median, interval95Ms: bounds,
    signP: phase === 'aa' ? Math.min(1, 2 * Math.min(signP, binomialLowerTail(positive + negative, positive))) : signP,
    medianAbsoluteDifferenceMs: describe(differences.map(Math.abs)).median,
  },
  browserCpu: { samples: cpu.length, maximumPercentOfOneCore: cpu.length ? Math.max(...cpu) : null },
};
await writeFile(path.join(directory, 'analysis.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ runId: result.runId, valid: result.valid, total: result.total,
  comparison: result.comparison, browserCpu: result.browserCpu }, null, 2));

const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const mean = (entries, metric = 'titleMs') => entries.length
  ? entries.reduce((sum, row) => sum + row[metric], 0) / entries.length
  : null;
const conditions = ['desktop', 'mobile'].flatMap((profile) =>
  ['ssg', 'ssr', 'csr'].map((route) => ({ profile, route, entries: groups.get(route + '/' + profile) }))
).filter(({ entries }) => entries);
const midpoint = Math.floor(environment.runs / 2);
const colors = ['#2554a4', '#b65228'];

function plot(split, readiness = false) {
  const paired = split || readiness;
  const title = readiness ? 'Появление заголовка и готовность фильтров' : split ? 'Стабильность времени появления заголовка' : 'Среднее время появления заголовка витрины';
  const valuesByBar = conditions.map(({ entries }) => readiness
    ? [mean(entries), mean(entries.filter((row) => Number.isFinite(row.readyMs)), 'readyMs')]
    : split
    ? [mean(entries.filter((row) => row.run <= midpoint)), mean(entries.filter((row) => row.run > midpoint))]
    : [mean(entries)]);
  const tickStep = Math.max(50, Math.ceil(Math.max(...valuesByBar.flat()) / 2000) * 500);
  const ceiling = Math.ceil(Math.max(...valuesByBar.flat()) / tickStep) * tickStep;
  const bottom = 300;
  const left = 73;
  const y = (value) => bottom - 215 * value / ceiling;
  const step = 810 / conditions.length;
  const width = paired ? 42 : 62;
  const items = [];
  for (let tick = 0; tick <= ceiling; tick += tickStep) {
    items.push(`<path d="M${left} ${y(tick)}H883" stroke="#d7dee8"/><text x="64" y="${y(tick) + 4}" text-anchor="end">${format.format(tick)}</text>`);
  }
  conditions.forEach(({ route }, index) => {
    const center = left + step * (index + 0.5);
    items.push(`<text x="${center}" y="322" text-anchor="middle">${route.toUpperCase()}</text>`);
    valuesByBar[index].forEach((value, series) => {
      if (value === null) return;
      const x = center + (paired ? (series - 0.5) * 55 : 0);
      items.push(`<rect x="${x - width / 2}" y="${y(value)}" width="${width}" height="${bottom - y(value)}" fill="${colors[series]}"/><text x="${x}" y="${y(value) - 7}" text-anchor="middle">${format.format(value)}</text>`);
    });
  });
  for (const [profile, label] of [['desktop', 'Десктоп'], ['mobile', 'Мобильный профиль']]) {
    const indices = conditions.flatMap((condition, index) => condition.profile === profile ? [index] : []);
    if (!indices.length) continue;
    const center = left + step * (indices[0] + indices.length / 2);
    items.push(`<text x="${center}" y="343" text-anchor="middle" font-weight="bold">${label}</text>`);
  }
  const legend = paired
    ? (readiness ? ['Заголовок появился', 'Фильтры готовы'] : [`Первая половина · повторы 1–${midpoint}`, `Вторая половина · повторы ${midpoint + 1}–${environment.runs}`]).map((label, index) => {
      const x = left + index * 350;
      return `<rect x="${x}" y="49" width="13" height="13" fill="${colors[index]}"/><text x="${x + 20}" y="60">${label}</text>`;
    }).join('')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="910" height="397" viewBox="0 0 910 397" role="img"><title>${title}</title><rect width="100%" height="100%" fill="white"/><g font-family="Arial,sans-serif" font-size="13" fill="#192637"><text x="${left}" y="30" font-size="21" font-weight="bold">${title}</text>${legend}<text x="${left}" y="79">Среднее, мс</text>${items.join('')}<text x="478" y="376" text-anchor="middle">Профиль браузера и режим рендеринга</text></g></svg>`;
}

if (conditions.length) {
  await writeFile(path.join(directory, 'title-by-condition.svg'), plot(false));
  await writeFile(path.join(directory, 'title-by-order.svg'), plot(true));
  if (phase !== 'aa') await writeFile(path.join(directory, 'title-and-readiness.svg'), plot(false, true));
}

