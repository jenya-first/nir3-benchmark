# Nuxt

Nuxt renders every page on the server or at build time and hydrates the whole page in the browser. Data loading is universal: `useAsyncData` runs on the server for the initial page, its result travels in the page payload, and the browser does not request it again after hydration. During client navigation the browser runs the same loaders against the API.

## Versions

- Nuxt 4.6.3 with Nitro 2.13.5 (`node-server` preset);
- Vue 3.5.44, Vue Router 5.4.0, Vite 8.3.5;
- Node.js 24.21.0.

`nuxt.config.ts` disables telemetry and devtools and keeps Nuxt defaults otherwise, with these benchmark settings:

- `nitro.compressPublicAssets: false`; prerendering does not crawl links (`nitro.prerender.crawlLinks: false`), and catalog routes are listed from the fixtures;
- `NuxtLink` never prefetches (`experimental.defaults.nuxtLink.prefetch: false`), and the `build:manifest` hook removes `rel="prefetch"` hints for lazy chunks;
- `experimental.payloadExtraction: 'client'`: prerendered pages inline their payload, and `_payload.json` files serve only client navigation;
- `experimental.appManifest: false`: no build manifest request on the first client navigation and no checks for new builds;
- template asset URLs are not transformed, because shared images belong to the asset service.

Components and composables are auto-imported. No `@nuxt/image`, font module or server components are used.

## Experiment A routes

| Route                          | Rendering                        | Initial data                                                  |
| ------------------------------ | -------------------------------- | ------------------------------------------------------------- |
| `/`                            | Prerendered, hydrated            | Shared home content in the page component                     |
| `/catalogs`                    | Prerendered, hydrated            | Fixtures at build; the payload holds only the catalog list    |
| `/catalogs/[slug]`             | Prerendered, auxiliary, hydrated | Fixtures at build; unknown slugs return 404                   |
| `/showcases/motor-oils`        | SSR                              | One server API request for the current query                  |
| `/products/synthetic-oil-5w30` | SSR                              | Product and recommendations, two parallel server API requests |

Prerendering uses `routeRules` with `prerender: true`. Fixtures are imported only in the server branch of `useBuildData`; client navigation to a prerendered page loads its `_payload.json`, so fixtures never reach browser bundles.

Links use `NuxtLink` with client navigation. Navigating to the showcase or a product makes the page's API requests from the browser through `/api`. The showcase filter form is a plain GET form: without JavaScript it submits explicitly; after hydration a change submits page 1 as a full navigation. The purchase panel reads `localStorage` only after mounting.

Pages throw `createError()` with the HTTP status, and the single `error.vue` renders the showcase, product or general error UI from the error data. An invalid showcase query returns 400; unknown showcases, products, catalogs, island variants and paths return 404; a failed API request returns 502, as in Astro.

## Experiment B routes

All three routes render one Vue port of the Astro `ShowcaseModeApp` with the canonical input. The business DOM and the canonical action sequence are compared with the accepted Astro B evidence.

| Route                      | Nuxt configuration                                   | Initial data        | Initial HTML   | Server / browser data requests |
| -------------------------- | ---------------------------------------------------- | ------------------- | -------------- | ------------------------------ |
| `/benchmark/rendering/ssg` | Prerendered, `initialData` from fixtures at build    | Fixtures at build   | 24 products    | 0 / 0                          |
| `/benchmark/rendering/ssr` | Request-time `useAsyncData` with one API call        | Server API request  | 24 products    | 1 / 0                          |
| `/benchmark/rendering/csr` | Prerendered `<ClientOnly>` with a lazy app component | Browser API request | Fixed skeleton | 0 / 1                          |

The CSR page prerenders the shared skeleton as the `<ClientOnly>` fallback; the app chunk and its data are loaded only in the browser. History entries of the app change only the query through Vue Router, so the page is not reloaded. Form defaults are rendered as attributes (`:checked.attr`, `:selected.attr`), as in the React implementations. The SSR response carries `X-Render-Mode: ssr`. Nuxt has no mechanism to stream the page shell before its data, so there is no streamed SSR route.

## Islands series

`/benchmark/islands/[variant]` is request-time with one server API request using `delay=0`; unknown variants return 404. The whole page hydrates as one Vue tree. Each card contains one `IslandAction` component: hydrated with the page for `{count}-{load}`, and as `LazyIslandAction` with `hydrate-on-idle` for `{count}-{load}-idle`. Both variants ship the same JavaScript; the idle variant only defers hydrating the zones.

## Data access and environment

`useBenchmarkApi()` wraps the shared API client. On the server it uses `apiInternalOrigin`, rejects any other origin and logs every server API request with URL, status and duration; in the browser it uses `public.apiOrigin` relative to the page origin.

| Runtime config          | Variable                                                       | Production value            |
| ----------------------- | -------------------------------------------------------------- | --------------------------- |
| `apiInternalOrigin`     | `NUXT_API_INTERNAL_ORIGIN`                                     | `http://benchmark-api:4100` |
| `apiTimeoutMs`          | `NUXT_API_TIMEOUT_MS`                                          | `3000`                      |
| `public.datasetVersion` | `NUXT_PUBLIC_DATASET_VERSION` (build: `BENCH_DATASET_VERSION`) | `1.0.1`                     |
| `public.apiOrigin`      | `NUXT_PUBLIC_API_ORIGIN`                                       | `/api`                      |

## Cache, preload and transport

- Request-time routes have no `Cache-Control` header; every navigation makes its own server API requests.
- Prerendered routes are served from `.output/public` with an ETag and no `Cache-Control`, so the browser revalidates them.
- `/_nuxt/` files use `public, max-age=31536000, immutable`; shared images keep the asset service headers.
- The initial HTML lists the page's JavaScript modules as `modulepreload` links and carries the payload in `__NUXT_DATA__`. This is part of the framework and is not removed.
- Nuxt inlines page CSS into a `<style>` element of the server HTML (`features.inlineStyles`, default); the global stylesheet stays a file.

## Delivery

`infra/compose.nuxt.yaml` adds the `nuxt` service and switches the reverse proxy to it; Astro is excluded from the dependency graph. The image runs the Nitro server (`.output/server/index.mjs`) on port 3000 with its traced dependencies. HTTP compression is off at every layer, the proxy buffers neither frontend nor API responses, and API responses are `no-store`.

## Running

Start the production stack with Nuxt instead of the current frontend:

```bash
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml -f infra/compose.next.yaml -f infra/compose.sveltekit.yaml -f infra/compose.nuxt.yaml stop astro react-vite next sveltekit
docker compose -f infra/compose.yaml -f infra/compose.nuxt.yaml up -d --build --wait
```

The public origin stays `http://127.0.0.1:8080`. To return to Astro, stop `nuxt` with the same combined configuration and start the base configuration.

For local development, build fixtures and start the API as for Astro, then run `npm run dev --workspace @nir3/nuxt`. Nuxt listens at `http://localhost:3000`, proxies `/api` to the local API and serves `/assets` and `/design` from the shared local directories.

## Checks

`npm run verify:stage -- --target nuxt` runs the complete acceptance. Besides the shared steps it checks each canonical route over HTTP (`tools/verify-server-http.mjs`): server data requests per navigation, including a repeated request-time navigation, prerendered output, content visible before JavaScript and the absence of fixtures in browser chunks. The browser suite in `apps/nuxt/test/browser` reuses the shared scenarios, including the idle islands scenario, and adds routes, error statuses, payload navigation, history and cold-navigation measurement checks. Vue reports hydration mismatches as console errors; the route checks also require the server `<main>` element to survive hydration and its text to match the server HTML. The B business DOM and actions are compared with the latest passing Astro run.
