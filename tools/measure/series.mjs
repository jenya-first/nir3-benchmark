// Measurement series: routes, readiness and the browser profiles.

export const profiles = {
  desktop: { viewport: { width: 1440, height: 900 } },
  // Lighthouse mobile defaults: 4x CPU slowdown and Slow 4G (150 ms RTT, 1.6 Mbit/s down).
  mobile: {
    viewport: { width: 390, height: 844 },
    cpuThrottlingRate: 4,
    network: { latency: 150, downloadThroughput: 204_800, uploadThroughput: 96_000 },
  },
};
export const caches = ['cold', 'warm'];

// Long tasks after readiness still count until the main thread has had this time to settle.
export const settleMs = 2000;

const renderingModes = {
  astro: ['ssg', 'ssr', 'ssr-stream', 'csr'],
  'react-vite': ['csr'],
  next: ['ssg', 'ssr', 'ssr-stream', 'csr'],
  sveltekit: ['ssg', 'ssr', 'ssr-stream', 'csr'],
  nuxt: ['ssg', 'ssr', 'csr'],
};
// Lazy hydration variants exist only where the framework has an idle strategy.
const idleIslands = new Set(['astro', 'nuxt']);
const islandCounts = [1, 6, 24, 48];
const islandLoads = ['none', 'light', 'heavy'];

const visibleContent = { type: 'elements', identifiers: ['nir3-title', 'nir3-media'] };

export function seriesRoutes(series, app) {
  if (series === 'b')
    return renderingModes[app].map((mode) => ({
      name: mode,
      path: `/benchmark/rendering/${mode}`,
      ready: { type: 'selector', selector: '[data-testid="mode-app"][data-ready="true"]' },
    }));
  if (series === 'islands')
    return (idleIslands.has(app) ? ['', '-idle'] : ['']).flatMap((suffix) =>
      islandCounts.flatMap((count) =>
        islandLoads.map((load) => ({
          name: `${count}-${load}${suffix}`,
          path: `/benchmark/islands/${count}-${load}${suffix}`,
          ready: { type: 'marks', name: 'nir3:island-ready', count },
        })),
      ),
    );
  if (series === 'a')
    return [
      { name: 'home', path: '/', ready: visibleContent },
      { name: 'catalogs', path: '/catalogs', ready: visibleContent },
      { name: 'showcase', path: '/showcases/motor-oils', ready: visibleContent },
      {
        name: 'product',
        path: '/products/synthetic-oil-5w30',
        ready: { type: 'selector', selector: '[data-testid="purchase-island"][data-ready="true"]' },
      },
    ];
  throw new Error(`Unknown series ${series}; use b, islands or a.`);
}
