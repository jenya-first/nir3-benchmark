import { test, expect } from '../support/test.js';

test('the primary Linux browser profile matches its recorded parameters', async ({
  page,
  browser,
}, testInfo) => {
  await page.goto('/');
  const environment = await page.evaluate(() => ({
    dpr: devicePixelRatio,
    locale: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewport: { width: innerWidth, height: innerHeight },
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));
  expect(browser.version()).toBe('140.0.7339.186');
  expect(environment).toEqual({
    dpr: 1,
    locale: 'ru-RU',
    timezone: 'Europe/Moscow',
    viewport: { width: 1440, height: 900 },
    dark: false,
    reducedMotion: true,
  });
  await testInfo.attach('browser-environment', {
    body: JSON.stringify(
      { platform: process.platform, browserVersion: browser.version(), ...environment },
      null,
      2,
    ),
    contentType: 'application/json',
  });
});
