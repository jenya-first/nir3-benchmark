const origin = process.env.ASTRO_ORIGIN ?? 'http://127.0.0.1:4321';
const routes = ['/', '/catalogs', '/showcases/motor-oils', '/products/synthetic-oil-5w30'];

for (const route of routes) {
  const started = performance.now();
  const response = await fetch(`${origin}${route}`);
  const html = await response.text();
  const elapsed = performance.now() - started;
  if (!response.ok) throw new Error(`${route} returned HTTP ${response.status}.`);
  if (elapsed > 5_000)
    throw new Error(`${route} exceeded the 5000 ms smoke threshold (${elapsed.toFixed(1)} ms).`);
  if (
    /https?:\/\/(?!127\.0\.0\.1|localhost|astro\.benchmark\.local|api\.benchmark\.local|assets\.benchmark\.local)/.test(
      html,
    )
  ) {
    throw new Error(`${route} contains an uncontrolled external URL.`);
  }
  if (
    (route === '/' || route === '/catalogs') &&
    (html.includes('<astro-island') || /<script(?:\s|>)/.test(html))
  ) {
    throw new Error(`${route} unexpectedly contains application JavaScript.`);
  }
  console.log(`${route}: HTTP ${response.status}, ${elapsed.toFixed(1)} ms`);
}
