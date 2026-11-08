# SvelteKit

SvelteKit renders every page on the server or at build time and hydrates the whole page in the browser. Data comes from server `load` functions (`+page.server.ts`); the browser receives it with the HTML and does not request it again after hydration.

## Versions

- SvelteKit 3.1.1, Svelte 5.57.3;
- `@sveltejs/adapter-node` 6.0.1, `@sveltejs/vite-plugin-svelte` 7.3.1, Vite 8.3.5;
- Node.js 24.21.0.

The configuration lives in `vite.config.ts` (`sveltekit({ ... })`). `adapter-node` runs with `precompress: false`; version polling is off (`version.pollInterval: 0`); prerendering does not crawl links (`prerender.crawl: false`), so exactly the routes that opt in are prerendered. All packages, including workspace packages, are development dependencies: the build bundles them, and the production server needs no `node_modules`. Application modules are imported through `#lib` (`package.json` `imports`).

## Experiment A routes

| Route                          | Rendering                                      | Initial data                                                  |
| ------------------------------ | ---------------------------------------------- | ------------------------------------------------------------- |
| `/`                            | Prerendered, hydrated                          | Shared home content in the page component                     |
| `/catalogs`                    | Prerendered, hydrated                          | Fixtures at build; the page data holds only the catalog list  |
| `/catalogs/[slug]`             | Prerendered, auxiliary (`entries()`), hydrated | Fixtures at build; unknown slugs return 404                   |
| `/showcases/motor-oils`        | SSR                                            | One server API request for the current query                  |
| `/products/synthetic-oil-5w30` | SSR                                            | Product and recommendations, two parallel server API requests |

Links are plain anchors; after hydration the SvelteKit router follows them on the client and fetches the target route data (`__data.json`). Links have no `data-sveltekit-preload-*` attributes, so nothing is preloaded. The showcase filter form is a plain GET form: without JavaScript it submits explicitly; after hydration a change submits page 1 and the router performs the GET navigation. The product page keys the gallery and purchase panel by product, so their state starts over when the router reuses the page for another product. The purchase panel reads `localStorage` only after mounting.

Errors use `error()` from `load` and route `+error.svelte` pages: an invalid showcase query returns 400, unknown showcases, products, catalogs, island variants and paths return 404, and a failed API request returns 502, as in Astro.

## Experiment B routes

All four routes render one Svelte port of the Astro `ShowcaseModeApp` with the canonical input. The business DOM and the canonical action sequence are compared with the accepted Astro B evidence.

| Route                             | SvelteKit configuration                                            | Initial data        | Initial HTML                              | Server / browser data requests |
| --------------------------------- | ------------------------------------------------------------------ | ------------------- | ----------------------------------------- | ------------------------------ |
| `/benchmark/rendering/ssg`        | `prerender = true`, `initialData` from fixtures at build           | Fixtures at build   | 24 products                               | 0 / 0                          |
| `/benchmark/rendering/ssr`        | Request-time `load` with one API call                              | Server API request  | 24 products                               | 1 / 0                          |
| `/benchmark/rendering/ssr-stream` | Request-time `load` returning the unawaited API promise            | Server API request  | Skeleton; data later in the same response | 1 / 0                          |
| `/benchmark/rendering/csr`        | `prerender = true`; the app is imported dynamically after mounting | Browser API request | Fixed skeleton                            | 0 / 1                          |

The CSR page prerenders the shared skeleton; the app module and its data are loaded only in the browser. History entries of the app use shallow routing (`goto(url, { shallow: true })`), so the router keeps its own history state and leaving the page and returning to it works. The SSR response carries `X-Render-Mode: ssr`.

The streamed route renders the `{#await}` pending branch, the shared skeleton, before the API response. The resolved data follows in the same response as a script, and the client renders the showcase after hydration; without JavaScript the skeleton stays visible. The response carries `X-Render-Mode: ssr-stream`.

## Islands series

`/benchmark/islands/[variant]` is request-time with one server API request using `delay=0`; unknown variants return 404. The whole page hydrates as one Svelte tree, and each card contains one `IslandAction` component.

## Data access and environment

Environment variables are declared in `src/env.ts` and read through `$app/env/private` and `$app/env/public`. Server requests go through the shared API client with a SvelteKit adapter in `src/lib/server/api.ts`; the adapter rejects any origin other than `API_INTERNAL_ORIGIN` and logs every server API request with URL, status and duration. Browser requests use `PUBLIC_API_ORIGIN` relative to the page origin.

| Variable                | Context       | Production value            |
| ----------------------- | ------------- | --------------------------- |
| `API_INTERNAL_ORIGIN`   | server        | `http://benchmark-api:4100` |
| `BENCH_DATASET_VERSION` | server, build | `1.0.1`                     |
| `API_TIMEOUT_MS`        | server        | `3000`                      |
| `PUBLIC_API_ORIGIN`     | build         | `/api`                      |

## Cache, preload and transport

- Request-time routes have no `Cache-Control` header and an ETag; every navigation makes its own server API requests.
- Prerendered routes are served from the build output with an ETag and no `Cache-Control`, so the browser revalidates them.
- `/_app/immutable/` files use `public, max-age=31536000, immutable`; shared images keep the asset service headers.
- The initial HTML lists the page's JavaScript modules as `modulepreload` links and starts the app with an inline script that also carries the page data. This is part of the framework and is not removed.
- SvelteKit checks `/_app/version.json` when the tab regains focus or becomes visible; there is no polling.

## Delivery

`infra/compose.sveltekit.yaml` adds the `sveltekit` service and switches the reverse proxy to it; Astro is excluded from the dependency graph. The image runs the `adapter-node` server (`node build`) on port 3000. HTTP compression is off at every layer, the proxy buffers neither frontend nor API responses, and API responses are `no-store`.

## Running

Start the production stack with SvelteKit instead of the current frontend:

```bash
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml -f infra/compose.next.yaml -f infra/compose.sveltekit.yaml -f infra/compose.nuxt.yaml stop astro react-vite next nuxt
docker compose -f infra/compose.yaml -f infra/compose.sveltekit.yaml up -d --build --wait
```

The public origin stays `http://127.0.0.1:8080`. To return to Astro, stop `sveltekit` with the same combined configuration and start the base configuration.

For local development, build fixtures and start the API as for Astro, then run `npm run dev --workspace @nir3/sveltekit`. Vite listens at `http://127.0.0.1:5174`, proxies `/api` to the local API and serves `/assets` and `/design` from the shared local directories.

## Checks

`npm run verify:stage -- --target sveltekit` runs the complete acceptance. Besides the shared steps it checks each canonical route over HTTP (`tools/verify-server-http.mjs`): server data requests per navigation, including a repeated request-time navigation, prerendered output, content visible before JavaScript and the absence of fixtures in browser chunks. `tools/verify-streaming.mjs` checks that the streamed route sends the page shell at least 100 ms before the end of the response, without showcase data, and the data in the same response. The browser suite in `apps/sveltekit/test/browser` reuses the shared scenarios unchanged and adds routes, error statuses, history and cold-navigation measurement checks. Svelte repairs a failed hydration silently in production by mounting the app again, so the route checks also require the server `<main>` element to survive hydration and its text to match the server HTML. The B business DOM and actions are compared with the latest passing Astro run.
