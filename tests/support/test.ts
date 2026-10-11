import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page, baseURL }, use, testInfo) => {
    const allowedOrigin = new URL(baseURL!).origin;
    const requests: { url: string; type: string; status?: number | string }[] = [];
    const violations: string[] = [];
    page.on('request', (request) => {
      requests.push({ url: request.url(), type: request.resourceType() });
      if (new URL(request.url()).origin !== allowedOrigin)
        violations.push(`Unexpected origin: ${request.url()}`);
    });
    page.on('response', (response) => {
      const request = requests.findLast((item) => item.url === response.url());
      if (request) request.status = response.status();
      if (new URL(response.url()).origin !== allowedOrigin)
        violations.push(`Unexpected response origin: ${response.url()}`);
      if (response.status() >= 400 && response.request().resourceType() !== 'document')
        violations.push(`Resource HTTP ${response.status()}: ${response.url()}`);
    });
    page.on('requestfailed', (request) => {
      const failure = request.failure()?.errorText ?? 'unknown failure';
      const url = new URL(request.url());
      const cancelledDataRequest =
        failure === 'net::ERR_ABORTED' &&
        url.origin === allowedOrigin &&
        url.pathname.startsWith('/api/v1/showcases/');
      if (!cancelledDataRequest) violations.push(`Resource failed: ${request.url()} (${failure})`);
      const item = requests.findLast((item) => item.url === request.url());
      if (item) item.status = cancelledDataRequest ? 'cancelled' : failure;
    });
    page.on('pageerror', (error) => violations.push(`Page error: ${error.message}`));
    await use(page);
    await testInfo.attach('browser-network', {
      body: JSON.stringify({ allowedOrigin, requests, violations }, null, 2),
      contentType: 'application/json',
    });
    expect(violations, 'passive browser origin and resource checks').toEqual([]);
  },
});
export { expect };
