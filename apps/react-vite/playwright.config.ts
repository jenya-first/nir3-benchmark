import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';
import referenceConfig from '../../playwright.config';

const root = fileURLToPath(new URL('../../', import.meta.url));
export default defineConfig({
  ...referenceConfig,
  testDir: './test/browser',
  snapshotPathTemplate: path.join(root, 'tests/__snapshots__/visual/reference.spec.ts/{arg}{ext}'),
  reporter: [
    ['list'],
    [
      'json',
      {
        outputFile: process.env.ACCEPTANCE_DIR
          ? path.join(process.env.ACCEPTANCE_DIR, 'playwright-results.json')
          : path.join(root, 'artifacts/react-vite/playwright-results.json'),
      },
    ],
  ],
  outputDir: path.join(root, 'test-results/react-vite'),
});
