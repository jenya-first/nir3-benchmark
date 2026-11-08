# Next.js

Next.js uses the App Router. Content stays in Server Components; only interactive areas are Client Components, which receive their initial props from the server and do not request the same data again after mounting.

## Versions

- Next.js 16.4.3, built with Turbopack;
- React 19.3.0, React DOM 19.3.0;
- Node.js 24.21.0.

`next.config.ts` uses `output: 'standalone'`, `compress: false`, `images.unoptimized: true` and `poweredByHeader: false`. Shared workspace packages are compiled through `transpilePackages`. Next telemetry is disabled in the config. No `next/image`, `next/font`, ISR, Partial Prerendering or Cache Components are used.

## Experiment A routes

| Route                          | Rendering                               | Initial data                                                  | Client Components          |
| ------------------------------ | --------------------------------------- | ------------------------------------------------------------- | -------------------------- |
| `/`                            | SSG (`dynamic = 'force-static'`)        | Shared home content at build                                  | None                       |
| `/catalogs`                    | SSG (`dynamic = 'force-static'`)        | Fixtures at build                                             | None                       |
| `/catalogs/[slug]`             | SSG, auxiliary (`generateStaticParams`) | Fixtures at build; unknown slugs return 404                   | None                       |
| `/showcases/motor-oils`        | SSR (`dynamic = 'force-dynamic'`)       | One server API request for the current query                  | Filter form                |
| `/products/synthetic-oil-5w30` | SSR (`dynamic = 'force-dynamic'`)       | Product and recommendations, two parallel server API requests | Gallery and purchase panel |

Pages and their `generateMetadata` share one request through React `cache()`, so metadata adds no API calls. `htmlLimitedBots: /.*/` keeps metadata in the initial `<head>` instead of streaming it.

The showcase filter form is a plain GET form: without JavaScript it submits explicitly, after hydration a change submits page 1. Pagination, header, footer and card links use `next/link` with client navigation. Without JavaScript, all four pages show their main content and the showcase filters work through GET navigation; gallery and purchase stay inactive. The purchase panel reads `localStorage` only after mounting, so the server HTML matches the first client render.

Unknown showcases and products call `notFound()` and return 404 with the route error UI. An invalid showcase query shows the error UI with HTTP 200, because App Router pages cannot set a 400 status. A failed API request renders the error boundary with HTTP 500.

## Experiment B routes

All four routes render one local port of the Astro `ShowcaseModeApp` Client Component with the canonical input. The business DOM and the canonical action sequence are compared with the accepted Astro B evidence.

| Route                             | Next configuration                                                                         | Initial data        | Initial HTML                                    | Server / browser data requests |
| --------------------------------- | ------------------------------------------------------------------------------------------ | ------------------- | ----------------------------------------------- | ------------------------------ |
| `/benchmark/rendering/ssg`        | `force-static`, `initialData` from fixtures at build                                       | Fixtures at build   | 24 products                                     | 0 / 0                          |
| `/benchmark/rendering/ssr`        | `force-dynamic`, `initialData` from a request-time API call                                | Server API request  | 24 products                                     | 1 / 0                          |
| `/benchmark/rendering/ssr-stream` | `force-dynamic`, an async Server Component inside `<Suspense>`                             | Server API request  | Skeleton, then 24 products in the same response | 1 / 0                          |
| `/benchmark/rendering/csr`        | `force-static` page with a Client Component wrapper using `next/dynamic` with `ssr: false` | Browser API request | Fixed skeleton                                  | 0 / 1                          |

The CSR wrapper renders the shared skeleton on the server; the app module and its data are loaded only in the browser. The SSR response carries `X-Render-Mode: ssr`.

The streamed route sends the shared skeleton as the `<Suspense>` fallback before the API response. The resolved showcase follows in the same response as a hidden block that an inline script swaps in; without JavaScript the skeleton stays visible. The response carries `X-Render-Mode: ssr-stream`.

## Islands series

`/benchmark/islands/[variant]` is request-time (`force-dynamic`) with one server API request using `delay=0`; unknown variants call `notFound()`. Cards are Server Component markup with plain anchors, and each card contains one `IslandAction` Client Component, so all zones hydrate within one React tree.

## Data access and environment

Server requests go through the shared API client with a Next adapter in `src/lib/server-api.ts`. The adapter rejects any origin other than `API_INTERNAL_ORIGIN`, passes `cache: 'no-store'` to every fetch and logs every server API request with URL, status and duration. Browser requests use `NEXT_PUBLIC_API_ORIGIN` relative to the page origin.

| Variable                 | Context       | Production value            |
| ------------------------ | ------------- | --------------------------- |
| `API_INTERNAL_ORIGIN`    | server        | `http://benchmark-api:4100` |
| `BENCH_DATASET_VERSION`  | server, build | `1.0.1`                     |
| `API_TIMEOUT_MS`         | server        | `3000`                      |
| `PUBLIC_ORIGIN`          | server, build | `http://127.0.0.1:8080`     |
| `NEXT_PUBLIC_API_ORIGIN` | build         | `/api`                      |

`PUBLIC_ORIGIN` is the metadata base for canonical links.

## Cache, prefetch and transport

- Request-time routes return `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`; every navigation makes its own server API requests.
- Prerendered routes are served from the build output with `x-nextjs-prerender: 1`, `Cache-Control: s-maxage=31536000` and an ETag. Without `max-age`, the browser revalidates them.
- `/_next/static/` files use `public, max-age=31536000, immutable`; shared images keep the asset service headers.
- Every `next/link` has `prefetch={false}`; initial loads make no background RSC requests. Following a link fetches the target RSC payload (`?_rsc=`); for request-time routes the server then makes the page's API requests.
- Server HTML includes the inline RSC payload and the React runtime; this transport is part of the framework and is not removed.
- Pages other than `/benchmark/rendering/ssr-stream` have no Suspense boundaries, so their HTML is sent after the page data is ready. The reverse proxy does not buffer frontend responses.

## Delivery

`infra/compose.next.yaml` adds the `next` service and switches the reverse proxy to it; Astro is excluded from the dependency graph. The image runs the standalone Node server on port 3000 with only its traced dependencies. HTTP compression is off at every layer, the proxy buffers neither frontend nor API responses, and API responses are `no-store`.

## Running

Start the production stack with Next instead of the current frontend:

```bash
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml -f infra/compose.next.yaml -f infra/compose.sveltekit.yaml -f infra/compose.nuxt.yaml stop astro react-vite sveltekit nuxt
docker compose -f infra/compose.yaml -f infra/compose.next.yaml up -d --build --wait
```

The public origin stays `http://127.0.0.1:8080`. To return to Astro, stop `next` with the same combined configuration and start the base configuration.

For local development, build fixtures and start the API as for Astro, then run `npm run dev --workspace @nir3/next`. Next listens at `http://127.0.0.1:3000` and rewrites `/api` to the local API. Development-only route handlers (`*.dev.ts`) serve `/assets` and `/design` from the shared local directories; production builds exclude them.

## Checks

`npm run verify:stage -- --target next` runs the complete acceptance. Besides the shared steps it checks each canonical route over HTTP: server data requests per navigation, including a repeated request-time navigation, prerender headers, cache headers, content visible before JavaScript and the absence of fixtures in browser chunks. `tools/verify-streaming.mjs` checks that the streamed route sends the page shell at least 100 ms before the end of the response, without showcase data, and the data in the same response. The browser suite in `apps/next/test/browser` reuses the shared no-JS, showcase, product, rendering-mode and visual scenarios unchanged and adds Next routes, hydration-error and cold-navigation measurement checks. The B business DOM and actions are compared with the latest passing Astro run.
