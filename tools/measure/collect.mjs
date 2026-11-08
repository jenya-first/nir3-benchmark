import { appendFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { observe, readMetrics } from './observers.mjs';
import { profiles, settleMs } from './series.mjs';

// Runs inside the Linux runner image: one cold or warm navigation per measurement, in random order
// within each repetition. The plan comes from tools/measure.mjs.
const planFile = process.argv[2];
const plan = JSON.parse(await readFile(planFile, 'utf8'));
const output = path.dirname(planFile);
const rawFile = path.join(output, 'raw.jsonl');
const timeoutMs = 60_000;

// Deterministic shuffle, so the recorded seed reproduces the order.
function random(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const next = random(plan.seed);
const shuffle = (items) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(next() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
};

const browser = await chromium.launch();
await writeFile(
  path.join(output, 'browser.json'),
  JSON.stringify({ chromium: browser.version() }, null, 2),
);

async function measure(cell) {
  const profile = profiles[cell.profile];
  const context = await browser.newContext({
    viewport: profile.viewport,
    deviceScaleFactor: 1,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const errors = [];
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.clearBrowserCache');
    if (profile.cpuThrottlingRate)
      await session.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuThrottlingRate });
    if (profile.network)
      await session.send('Network.emulateNetworkConditions', {
        offline: false,
        ...profile.network,
      });
    await page.addInitScript(observe, cell.ready);
    const url = plan.origin + cell.path;
    const waitForReady = async () => {
      await page.waitForFunction(() => window.__nir3?.readyAt !== null, null, {
        timeout: timeoutMs,
        polling: 50,
      });
      if (cell.ready.type === 'elements')
        await page.waitForLoadState('networkidle', { timeout: timeoutMs });
    };
    // A warm navigation repeats the page in the same context after the cache has been filled.
    if (cell.cache === 'warm') {
      await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
      await waitForReady();
    }
    await page.goto(url, { waitUntil: 'commit', timeout: timeoutMs });
    await waitForReady();
    await page.waitForTimeout(settleMs);
    const metrics = await page.evaluate(readMetrics, settleMs);
    return { ...metrics, errors };
  } catch (error) {
    return { error: error.message.split('\n')[0], errors };
  } finally {
    await context.close();
  }
}

const total = plan.runs * plan.cells.length;
let done = 0;
for (let run = 1; run <= plan.runs; run++)
  for (const cell of shuffle(plan.cells)) {
    const started = Date.now();
    const result = await measure(cell);
    done++;
    await appendFile(
      rawFile,
      JSON.stringify({
        target: plan.target,
        series: plan.series,
        route: cell.route,
        path: cell.path,
        profile: cell.profile,
        cache: cell.cache,
        run,
        wallMs: Date.now() - started,
        ...result,
      }) + '\n',
    );
    console.log(
      `[${done}/${total}] ${cell.route} ${cell.profile} ${cell.cache}: ${
        result.error ?? `ready ${Math.round(result.readyMs)} ms`
      }`,
    );
  }
await browser.close();
