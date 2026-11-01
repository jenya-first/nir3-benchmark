import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function collectBrowserEvidence(root, output, app = 'astro') {
  const report = await readFile(path.join(output, 'playwright-results.json'), 'utf8')
    .then(JSON.parse)
    .catch(() => null);
  if (!report) return [];
  const cases = [];
  const network = [];
  const evidence = {};
  async function visit(suite, ancestors = []) {
    const titles = [...ancestors, suite.title].filter(Boolean);
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests) {
        const name = [...titles, spec.title].join(' / ');
        cases.push({
          name,
          file: spec.file,
          networkScope: test.annotations?.some(
            (item) => item.type === 'network-scope' && item.description === 'http-only',
          )
            ? 'http-only'
            : 'browser',
          status:
            test.status === 'expected'
              ? 'passed'
              : test.status === 'skipped'
                ? 'not run'
                : 'failed',
        });
        const result = test.results.at(-1);
        for (const attachment of result?.attachments ?? []) {
          if (
            ![
              'browser-network',
              'business-dom-parity',
              'browser-environment',
              'resource-sizes',
            ].includes(attachment.name)
          )
            continue;
          const content = attachment.body
            ? Buffer.from(attachment.body, 'base64').toString('utf8')
            : await readFile(
                attachment.path.replace(/^\/workspace(?=\/)/, root.replaceAll('\\', '/')),
                'utf8',
              );
          const value = JSON.parse(content);
          if (attachment.name === 'browser-network') network.push({ test: name, ...value });
          else if (attachment.name === 'resource-sizes')
            (evidence[attachment.name] ??= []).push(value);
          else evidence[attachment.name] = value;
        }
      }
    for (const child of suite.suites ?? []) await visit(child, titles);
  }
  for (const suite of report.suites) await visit(suite);
  await writeFile(path.join(output, 'browser-checks.json'), JSON.stringify(cases, null, 2));
  await writeFile(path.join(output, 'browser-network.json'), JSON.stringify(network, null, 2));
  for (const [name, value] of Object.entries(evidence))
    await writeFile(path.join(output, `${name}.json`), JSON.stringify(value, null, 2));
  if (evidence['business-dom-parity']) {
    const countsPath = path.join(output, 'api-request-counts.json');
    const counts = JSON.parse(await readFile(countsPath, 'utf8').catch(() => '{}'));
    counts.initialBrowser = evidence['business-dom-parity'].initialBrowserRequests;
    await writeFile(countsPath, JSON.stringify(counts, null, 2));
  }
  const goldens = [];
  for (const name of [
    'home',
    'catalogs',
    'showcase',
    'showcase-premium',
    'product',
    'product-variant-2',
  ])
    for (const viewport of ['desktop', 'mobile']) {
      const file = `tests/__snapshots__/visual/reference.spec.ts/${name}-${viewport}-linux.png`;
      const bytes = await readFile(path.join(root, file)).catch(() => null);
      goldens.push(
        bytes
          ? {
              file,
              sha256: createHash('sha256').update(bytes).digest('hex'),
              bytes: bytes.length,
              width: bytes.readUInt32BE(16),
              fullPageHeight: bytes.readUInt32BE(20),
            }
          : { file, status: 'not run' },
      );
    }
  await writeFile(path.join(output, 'visual-baseline.json'), JSON.stringify(goldens, null, 2));
  const group = (name, selected) => ({
    name,
    status:
      selected.length === 0 || selected.some((item) => item.status === 'not run')
        ? 'not run'
        : selected.every((item) => item.status === 'passed')
          ? 'passed'
          : 'failed',
    command: ['npx', 'playwright', 'test'],
    exitCode: null,
    caseCount: selected.length,
  });
  const completeSuite =
    app === 'react-vite'
      ? cases.some((item) => item.name.includes('without JavaScript')) &&
        cases.some((item) => item.file.includes('rendering-csr')) &&
        cases.some((item) => item.file.includes('measurements')) &&
        cases.filter((item) => item.file.includes('visual')).length === 12
      : cases.some((item) => item.file.includes('no-js')) &&
        cases.some((item) => item.file.includes('rendering-modes')) &&
        (app === 'astro' || cases.some((item) => item.file.includes('measurements'))) &&
        cases.filter((item) => item.file.includes('visual')).length === 12;
  return [
    group(
      'browser-e2e',
      cases.filter((item) => !item.file.includes('visual')),
    ),
    group(
      'browser-no-js',
      cases.filter(
        (item) =>
          item.file.includes('no-js') ||
          item.name.includes('JavaScript false') ||
          item.name.includes('without JavaScript'),
      ),
    ),
    group(
      'browser-visual',
      cases.filter((item) => item.file.includes('visual')),
    ),
    {
      name: 'browser-network',
      status:
        !completeSuite ||
        network.length !== cases.filter((item) => item.networkScope === 'browser').length
          ? 'not run'
          : network.every((item) => item.violations.length === 0)
            ? 'passed'
            : 'failed',
      command: ['npx', 'playwright', 'test'],
      exitCode: null,
      caseCount: network.length,
      httpOnlyCaseCount: cases.filter((item) => item.networkScope === 'http-only').length,
    },
  ];
}
