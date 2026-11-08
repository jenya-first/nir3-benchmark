// Aggregation of raw measurements: one row per cell and metric with robust statistics.

export const metrics = [
  'ttfbMs',
  'fcpMs',
  'lcpMs',
  'titleMs',
  'mediaMs',
  'readyMs',
  'visibleToReadyMs',
  'tbtMs',
  'longTasks',
  'longestTaskMs',
  'cls',
  'jsTransferBytes',
  'jsDecodedBytes',
  'totalTransferBytes',
  'documentTransferBytes',
];
export const cellKeys = ['target', 'series', 'route', 'profile', 'cache'];

// Linear interpolation between closest ranks (the common "type 7" definition).
export function quantile(sorted, q) {
  if (sorted.length === 0) return null;
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

export function describe(values) {
  const sorted = values.filter((value) => typeof value === 'number').sort((a, b) => a - b);
  if (sorted.length === 0)
    return { n: 0, median: null, q1: null, q3: null, iqr: null, min: null, max: null };
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  return {
    n: sorted.length,
    median: quantile(sorted, 0.5),
    q1,
    q3,
    iqr: q3 - q1,
    min: sorted[0],
    max: sorted.at(-1),
  };
}

// Failed navigations are reported separately and never enter the statistics.
export function summarize(rows) {
  const cells = new Map();
  for (const row of rows) {
    const key = cellKeys.map((name) => row[name]).join('\u0000');
    if (!cells.has(key)) cells.set(key, { cell: row, ok: [], failed: 0 });
    const entry = cells.get(key);
    if (row.error || row.errors?.length) entry.failed++;
    else entry.ok.push(row);
  }
  return [...cells.values()].flatMap(({ cell, ok, failed }) =>
    metrics.map((metric) => ({
      ...Object.fromEntries(cellKeys.map((name) => [name, cell[name]])),
      metric,
      failed,
      ...describe(ok.map((row) => row[metric])),
    })),
  );
}

export function toCsv(rows) {
  if (rows.length === 0) return '';
  const columns = Object.keys(rows[0]);
  const format = (value) =>
    value === null || value === undefined
      ? ''
      : typeof value === 'number'
        ? String(Number(value.toFixed(3)))
        : /[",\n]/.test(String(value))
          ? `"${String(value).replaceAll('"', '""')}"`
          : String(value);
  return (
    [
      columns.join(','),
      ...rows.map((row) => columns.map((name) => format(row[name])).join(',')),
    ].join('\n') + '\n'
  );
}
