# Astro

Astro is the reference implementation: server-rendered HTML with small React islands only where the page is interactive.

## Versions

- Astro 7.3.8 with `@astrojs/node` 11.1.7 in standalone mode;
- `@astrojs/react` 7.0.1, React 19.3.0;
- Node.js 24.21.0.

`astro.config.mjs` uses `output: 'server'` with per-route `prerender`, `prefetch: false` and `trailingSlash: 'never'`. The config validates fixture integrity before every build; a mismatch stops the build.

## Experiment A routes

| Route                          | Rendering      | Initial data                                                  | Client JavaScript                            |
| ------------------------------ | -------------- | ------------------------------------------------------------- | -------------------------------------------- |
| `/`                            | SSG            | Shared home content at build                                  | None                                         |
| `/catalogs`                    | SSG            | Fixtures at build                                             | None                                         |
| `/catalogs/[slug]`             | SSG, auxiliary | Fixtures at build                                             | None                                         |
| `/showcases/motor-oils`        | SSR            | One server API request for the current query                  | None; filters use GET forms                  |
| `/products/synthetic-oil-5w30` | SSR            | Product and recommendations, two parallel server API requests | Gallery and purchase islands (`client:load`) |

Showcase filter and sort changes submit page 1; pagination renders separate links that keep active filters. Without JavaScript, all four pages show their main content and the showcase filters work through GET navigation; product gallery and purchase islands stay inactive.

## Experiment B routes

All four routes render one `ShowcaseModeApp` React tree with the canonical input: `motor-oils`, page 1, 24 products, `price-asc`, no filters.

| Route                             | Astro configuration                            | Initial data        | Initial HTML                                       | Server / browser data requests |
| --------------------------------- | ---------------------------------------------- | ------------------- | -------------------------------------------------- | ------------------------------ |
| `/benchmark/rendering/ssg`        | `prerender = true`, `client:load`              | Fixtures at build   | 24 products                                        | 0 / 0                          |
| `/benchmark/rendering/ssr`        | `prerender = false`, `client:load`             | Server API request  | 24 products                                        | 1 / 0                          |
| `/benchmark/rendering/ssr-stream` | `prerender = false`, data in a child component | Server API request  | Page chrome, then 24 products in the same response | 1 / 0                          |
| `/benchmark/rendering/csr`        | `prerender = true`, `client:only="react"`      | Browser API request | Fixed skeleton                                     | 0 / 1                          |

CSR here is a React application hosted by an Astro page; Astro components do not run in the browser. Direct entry with a query is normalized to the canonical input. After hydration, filtering, sorting, pagination and history navigation use the same client code in all modes.

The streamed route relies on in-order HTML streaming: the page awaits the API in `StreamedShowcase.astro`, so the layout and header are sent before the response from the API, and the island with 24 products follows in the same response. Astro cannot replace HTML that has already been sent, so the stream has no skeleton; without JavaScript the showcase is visible. The response carries `X-Render-Mode: ssr-stream`.

## Islands series

`/benchmark/islands/[variant]` is rendered on request (`prerender = false`) with one server API request using `delay=0`. Cards are static Astro markup; each card contains one `IslandAction` React island, so the page has one independent hydration root per zone. Zones use `client:load`; the `{count}-{load}-idle` variants use `client:idle`, which hydrates them once the browser is idle. Unknown variants return 404.

## Data access and environment

Server requests go through the shared API client with an Astro env adapter in `src/lib/api`. The adapter rejects any origin other than `API_INTERNAL_ORIGIN` and logs every server API request with URL, status and duration. Browser requests use `PUBLIC_API_ORIGIN`.

| Variable                | Context | Production value            |
| ----------------------- | ------- | --------------------------- |
| `API_INTERNAL_ORIGIN`   | server  | `http://benchmark-api:4100` |
| `PUBLIC_API_ORIGIN`     | client  | `http://127.0.0.1:8080/api` |
| `PUBLIC_ASSET_ORIGIN`   | client  | `http://127.0.0.1:8080`     |
| `BENCH_DATASET_VERSION` | server  | `1.0.1`                     |
| `API_TIMEOUT_MS`        | server  | `3000`                      |

## Delivery

The `astro` service in `infra/compose.yaml` runs the Node adapter server behind the Nginx reverse proxy. HTTP compression is off, and the proxy buffers neither frontend nor API responses. Hashed client files are served with `public, max-age=31536000, immutable` by the Node adapter; shared images come from the asset service.

## Running

Production start and the shared checks are described in the [README](../../README.md). The base Compose configuration starts Astro.

For cross-origin local development, first run `npm run build --workspace @nir3/fixtures`, then start the API with `npm run dev --workspace @nir3/benchmark-api` and Astro with `npm run dev --workspace @nir3/astro` in separate terminals. Astro defaults to `http://localhost:4321`; to use `http://127.0.0.1:4321`, add `-- --host 127.0.0.1`. The API listens on `http://127.0.0.1:4100`, accepts both Astro origins and exposes `X-Dataset-Version`, `X-Request-ID` and `Server-Timing` to them. The development server serves `/assets/` and `/design/` from the shared local directories.
