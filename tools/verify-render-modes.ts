const origin = process.env.ASTRO_ORIGIN ?? 'http://127.0.0.1:4321';
const expectedTitle = 'Моторные масла';

const responses = await Promise.all(
  ['ssg', 'ssr', 'csr'].map(async (mode) => {
    const response = await fetch(`${origin}/benchmark/rendering/${mode}`);
    if (!response.ok) throw new Error(`${mode.toUpperCase()} returned HTTP ${response.status}.`);
    return { mode, response, html: await response.text() };
  }),
);
const byMode = Object.fromEntries(responses.map((item) => [item.mode, item]));
for (const mode of ['ssg', 'ssr']) {
  const html = byMode[mode]!.html;
  if (!html.includes(expectedTitle))
    throw new Error(`${mode.toUpperCase()} HTML has no showcase title.`);
  if ((html.match(/data-testid="mode-product-card"/g) ?? []).length !== 24)
    throw new Error(`${mode.toUpperCase()} HTML does not contain 24 product cards.`);
}
if (byMode.csr!.html.includes('data-testid="mode-product-card"'))
  throw new Error('CSR source unexpectedly contains product cards.');
if (!byMode.csr!.html.includes('data-testid="mode-skeleton"'))
  throw new Error('CSR source has no fixed skeleton.');
if (!byMode.csr!.html.includes('client="only"'))
  throw new Error('CSR source has no client-only island marker.');
if (byMode.ssr!.response.headers.get('x-render-mode') !== 'ssr')
  throw new Error('SSR response has no X-Render-Mode header.');

const entry = (html: string) => html.match(/component-url="([^"]*ShowcaseModeApp[^"]*)"/)?.[1];
const entries = [entry(byMode.ssg!.html), entry(byMode.ssr!.html), entry(byMode.csr!.html)];
if (entries.some((item) => !item) || new Set(entries).size !== 1)
  throw new Error(`Hydration entries differ: ${entries.join(', ')}`);
console.log(
  'Render modes verified: SSG and SSR contain 24 cards, CSR is a shell, hydration entry is shared.',
);
