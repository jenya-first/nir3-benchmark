// Browser-side code. Both functions are serialized into the page, so they use no outer scope.

// Installed before any page script: buffered observers for the metrics and the readiness signal.
export function observe(ready) {
  const state = {
    lcp: null,
    longTasks: [],
    elements: {},
    cls: 0,
    readyAt: null,
  };
  window.__nir3 = state;
  const listen = (type, onEntry, options = {}) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(onEntry)).observe({
        type,
        buffered: true,
        ...options,
      });
    } catch {
      /* Unsupported entry types simply stay empty. */
    }
  };
  const describe = (element) =>
    element
      ? `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${
          element.getAttribute('elementtiming') ? `[${element.getAttribute('elementtiming')}]` : ''
        }`
      : null;
  const markReady = (time) => {
    if (state.readyAt === null) state.readyAt = time;
  };

  listen('largest-contentful-paint', (entry) => {
    state.lcp = { time: entry.startTime, element: describe(entry.element), url: entry.url };
  });
  listen('longtask', (entry) => state.longTasks.push([entry.startTime, entry.duration]));
  listen('layout-shift', (entry) => {
    if (!entry.hadRecentInput) state.cls += entry.value;
  });
  listen('element', (entry) => {
    if (!(entry.identifier in state.elements))
      state.elements[entry.identifier] = entry.renderTime || entry.loadTime;
    if (
      ready.type === 'elements' &&
      ready.identifiers.every((identifier) => identifier in state.elements)
    )
      markReady(Math.max(...ready.identifiers.map((identifier) => state.elements[identifier])));
  });
  if (ready.type === 'marks') {
    let count = 0;
    listen('mark', (entry) => {
      if (entry.name === ready.name && ++count === ready.count) markReady(entry.startTime);
    });
  }
  if (ready.type === 'selector') {
    const observer = new MutationObserver(() => {
      if (!document.querySelector(ready.selector)) return;
      markReady(performance.now());
      observer.disconnect();
    });
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-ready'],
    });
  }
}

// Collected after readiness and the settle period.
export function readMetrics(settleMs) {
  const state = window.__nir3;
  const navigation = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
  const windowEnd = state.readyAt + settleMs;
  const tasks = state.longTasks.filter(
    ([start]) => (fcp === null || start >= fcp) && start <= windowEnd,
  );
  const resources = performance.getEntriesByType('resource');
  const isScript = (entry) =>
    entry.initiatorType === 'script' || /\.m?js(\?|$)/.test(new URL(entry.name).pathname);
  const sum = (entries, field) => entries.reduce((total, entry) => total + entry[field], 0);

  return {
    ttfbMs: navigation.responseStart,
    responseEndMs: navigation.responseEnd,
    domContentLoadedMs: navigation.domContentLoadedEventEnd,
    loadMs: navigation.loadEventEnd || null,
    fcpMs: fcp,
    lcpMs: state.lcp?.time ?? null,
    lcpElement: state.lcp?.element ?? null,
    titleMs: state.elements['nir3-title'] ?? null,
    mediaMs: state.elements['nir3-media'] ?? null,
    readyMs: state.readyAt,
    visibleToReadyMs:
      state.elements['nir3-title'] === undefined
        ? null
        : state.readyAt - state.elements['nir3-title'],
    tbtMs: tasks.reduce((total, [, duration]) => total + Math.max(0, duration - 50), 0),
    longTasks: tasks.length,
    longestTaskMs: Math.max(0, ...tasks.map(([, duration]) => duration)),
    cls: state.cls,
    jsTransferBytes: sum(resources.filter(isScript), 'transferSize'),
    jsDecodedBytes: sum(resources.filter(isScript), 'decodedBodySize'),
    totalTransferBytes: sum(resources, 'transferSize') + navigation.transferSize,
    documentTransferBytes: navigation.transferSize,
  };
}
