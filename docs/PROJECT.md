# NIR3 framework benchmark

## Research idea

The project compares frontend frameworks using a reconstructed oil-store interface, fixed local data and repeatable scenarios. It separates two experiments: framework-native implementations (A) and controlled rendering modes (B). Their results must be reported separately because they answer different questions.

Implemented applications are Astro 7.3.8, React + Vite 8.3.5 and Next.js 16.4.3, all with React 19.3.0, SvelteKit 3.1.1 with Svelte 5.57.3, and Nuxt 4.6.3 with Vue 3.5.44. All of them run on Node.js 24.21.0. Each implementation is described in `docs/frameworks/`.

## Experiment A: framework-native implementations

Each implementation uses the same pages, content, visual design and user scenarios, with rendering approaches appropriate to its framework.

| Scenario | Canonical route                | Astro                                 | React + Vite | Next.js                                     | SvelteKit             | Nuxt                  |
| -------- | ------------------------------ | ------------------------------------- | ------------ | ------------------------------------------- | --------------------- | --------------------- |
| Home     | `/`                            | SSG, no application JavaScript        | CSR          | SSG, Server Components                      | Prerendered, hydrated | Prerendered, hydrated |
| Catalogs | `/catalogs`                    | SSG, no hydration                     | CSR          | SSG, Server Components                      | Prerendered, hydrated | Prerendered, hydrated |
| Showcase | `/showcases/motor-oils`        | SSR with progressive enhancement      | CSR          | SSR, Client Component filter form           | SSR, hydrated         | SSR, hydrated         |
| Product  | `/products/synthetic-oil-5w30` | SSR with purchase and gallery islands | CSR          | SSR, gallery and purchase Client Components | SSR, hydrated         | SSR, hydrated         |

The showcase supports filters, sorting and pagination; the URL query is the source of its state. Product interactions include gallery navigation, variant selection and a cart persisted in browser storage under `nir3-cart-v1`. Local interactions do not request API data.

Initial data requests of the canonical pages, counted as server / browser endpoint requests:

| Scenario | Astro | React + Vite | Next.js | SvelteKit | Nuxt  |
| -------- | ----- | ------------ | ------- | --------- | ----- |
| Home     | 0 / 0 | 0 / 0        | 0 / 0   | 0 / 0     | 0 / 0 |
| Catalogs | 0 / 0 | 0 / 1        | 0 / 0   | 0 / 0     | 0 / 0 |
| Showcase | 1 / 0 | 0 / 1        | 1 / 0   | 1 / 0     | 1 / 0 |
| Product  | 2 / 0 | 0 / 2        | 2 / 0   | 2 / 0     | 2 / 0 |

Server-rendered implementations show the main content without JavaScript; the CSR implementation shows only its shell. Product and recommendation requests run in parallel in every implementation. Client navigation in Next.js fetches the RSC payload of the target route, in SvelteKit its route data, in Nuxt the page payload of prerendered routes or the API data of request-time routes; links never prefetch.

## Experiment B: controlled rendering modes

Within one framework, the rendering-mode routes use one component tree, the same styles, handlers and API endpoint. Only the place and time of initial rendering and of the first data request differ. All modes start from the canonical input: `motor-oils`, page 1, 24 products, `price-asc`, no filters. Direct entry with a query is normalized to this input; filtered deep links belong to experiment A. Subsequent filtering, sorting, pagination and history navigation use the same client code.

| Mode         | Initial HTML                                              | Server / browser data requests |
| ------------ | --------------------------------------------------------- | ------------------------------ |
| SSG          | 24 products                                               | 0 / 0                          |
| SSR          | 24 products, sent after the API response                  | 1 / 0                          |
| Streamed SSR | Page shell first, the showcase later in the same response | 1 / 0                          |
| CSR          | Fixed skeleton                                            | 0 / 1                          |

| Framework    | Routes                                          |
| ------------ | ----------------------------------------------- |
| Astro        | `/benchmark/rendering/{ssg,ssr,ssr-stream,csr}` |
| React + Vite | `/benchmark/rendering/csr` (CSR reference)      |
| Next.js      | `/benchmark/rendering/{ssg,ssr,ssr-stream,csr}` |
| SvelteKit    | `/benchmark/rendering/{ssg,ssr,ssr-stream,csr}` |
| Nuxt         | `/benchmark/rendering/{ssg,ssr,csr}`            |

Streamed SSR sends the page shell before the API response and the showcase data later in the same response, without a browser data request. The shell differs by framework, because each framework streams differently:

| Framework | Streaming mechanism                                  | Shell                    | How the showcase appears                                         | Without JavaScript |
| --------- | ---------------------------------------------------- | ------------------------ | ---------------------------------------------------------------- | ------------------ |
| Astro     | In-order HTML streaming up to the awaiting component | Page chrome, no skeleton | Server HTML appended to the stream                               | Showcase           |
| Next.js   | `<Suspense>` with the skeleton as fallback           | Page chrome and skeleton | Server HTML streamed in a hidden block, swapped by inline script | Skeleton           |
| SvelteKit | Unawaited promise from `load` with `{#await}`        | Page chrome and skeleton | Data streamed in a script; the client renders the showcase       | Skeleton           |

Nuxt and React + Vite have no comparable mechanism and have no streamed route.

Ready business DOM and the canonical action sequence are compared across all modes and frameworks, excluding only predefined diagnostic attributes; adjacent text nodes are compared as one text run.

## Islands series: interactive zones with controlled load

A separate series examines how the cost of making a page interactive depends on the number of independent interactive zones. It is not part of experiments A or B.

`/benchmark/islands/{count}-{load}` and `/benchmark/islands/{count}-{load}-idle` render the first `count` products of `motor-oils` (`price-asc`) as cards; each card contains one interactive zone, a favorites toggle stored in browser storage under `nir3-favorites-v1`. The page requests the showcase with the API delay override `delay=0`, so the configured API delay does not affect the series.

| Parameter | Values                   | Meaning                                |
| --------- | ------------------------ | -------------------------------------- |
| `count`   | 1, 6, 24, 48             | Number of interactive zones            |
| `load`    | `none`, `light`, `heavy` | 0, 1 000 or 10 000 work units per zone |
| `-idle`   | suffix present or absent | Zones hydrate when the browser is idle |

A work unit is a fixed number of integer operations executed synchronously while a zone renders in the browser, during hydration or client rendering. It never runs during server rendering and does not change the rendered output. Without the suffix, zones hydrate on load. The idle variants use the framework's lazy hydration and exist only where the framework has it: Astro (`client:idle`) and Nuxt (`hydrate-on-idle`). Zones are disabled until they mount; each mounted zone sets `data-ready` and records the `nir3:island-ready` performance mark.

| Framework    | Rendering | Interactive zones                                                                    |
| ------------ | --------- | ------------------------------------------------------------------------------------ |
| Astro        | SSR       | One `client:load` (`-idle`: `client:idle`) island per card: `count` hydration roots  |
| React + Vite | CSR       | Components of the single client application                                          |
| Next.js      | SSR       | One Client Component per card inside one hydrated tree; card links are plain anchors |
| SvelteKit    | SSR       | One component per card inside the hydrated page                                      |
| Nuxt         | SSR       | One component per card inside the hydrated page; `-idle` uses `hydrate-on-idle`      |

## Shared implementation and topology

Production Compose runs the selected application, a Fastify API, local asset serving and an Nginx reverse proxy. The proxy configuration is one template for every application; each Compose override only selects the frontend upstream. The public origin is `http://127.0.0.1:8080`; browser API calls use `/api/`, images use `/assets/`, and design resources use `/design/`. Every application is measured through the same production delivery: HTTP compression off, API and frontend responses unbuffered by the proxy, API responses `no-store`, hashed frontend files immutable. The API applies a fixed delay of 150 ms to data responses; the optional `delay` query parameter overrides it for one request (0–10 000 ms) and is used only by the islands series.

- `packages/contracts`: OpenAPI schema and generated TypeScript types.
- `packages/fixtures`: fixed dataset, validation and integrity metadata; server/build use only.
- `packages/styles`: shared CSS.
- `packages/benchmark-shared`: browser-safe API helpers, query handling, cart, money formatting, home content, islands series parameters and Element Timing names; no framework runtime dependency.
- `packages/test-kit`: shared test selectors, scenarios and assertions.

Framework-specific environment adapters remain inside applications. Shared runtime modules export explicit TypeScript subpaths, so applications must support compiling workspace TypeScript. Legacy projects under `old_projects/` are local reference material and do not participate in builds or runtime.

## Dataset and assets

Dataset `1.0.1` uses seed `20260822`. It contains 6 catalogs, 5 showcases and 64 products, including 48 products in `motor-oils`. The default page size is 24. The measured product is `synthetic-oil-5w30`, with two variants, three gallery entries and four recommendations.

The source export was made on 2026-08-29 from public data at `https://test-api.maslo-spb.ru`. The source motor-oil showcase contained 18 products; deterministic numbered variations expand it to the required 48 cards. Other exported products supply the remaining fixtures. The dataset represents controlled benchmark content, not current store inventory.

Runtime and CI use local fixtures and assets without accessing the legacy API. The explicit `fixtures:export` command is reserved for retrieving source data. Dataset and asset versions, SHA-256 hashes, byte sizes and image dimensions are maintained in `packages/fixtures/data/manifest.json` and `assets/manifest.json`.

Images use fixed local WebP files: hero at 1280×720 and 1920×1080, category/showcase at 480×320, cards at 360×360 and galleries at 800×800. Cards and recommendations load lazily; the home hero loads eagerly. The gallery entries contain identical image bytes, and both product variants use the same image. Navigation and variant selection remain distinct interactions.

## Verification and comparison conditions

Automated checks cover contracts, fixtures, types, production builds, initial HTML and API request counts, browser interactions, operation without JavaScript, visual references and observed network requests. Tests are shared between applications and parameterized by the expected behavior of each implementation.

The primary browser environment is pinned in the test Docker image. Visual checks use Linux Chromium, DPR 1, `ru-RU`, `Europe/Moscow`, light colors, reduced motion and full-page captures at 1440×900 and 390×844. Scenarios cover the four canonical pages, the premium-filtered showcase and the second product variant. All applications are compared against the same visual references.

Acceptance records exact package/runtime/browser versions, source/lock/data/asset/CSS/visual hashes, production image identities, browser and server API counts and correctness checks. Cold full navigations record Resource Timing `transferSize`, `encodedBodySize` and `decodedBodySize` through readiness and loading of all visible and lazy images, with the Chromium HTTP cache cleared before each navigation. These single-run values describe transferred resources; they are not statistical performance results.

### Resource isolation

Server processes and the browser run on separate CPUs of the Docker VM, so server rendering and browser work do not compete for the same cores. The layout assumes a VM with 8 CPUs and at least 6 GB of memory:

| Process                        | CPUs | Memory limit |
| ------------------------------ | ---- | ------------ |
| Reverse proxy and asset server | 0    | 256 MB each  |
| Benchmark API                  | 1    | 512 MB       |
| Frontend application           | 2–3  | 1 GB         |
| Browser (Linux runner)         | 4–7  | —            |

Compose sets the CPU sets and memory limits for every stack; the acceptance and measurement runners start the browser with the browser CPU set, records the actual layout, the host and the Docker VM in `environment.json`, and fails if a running service has no limits. On a machine with a different VM size the layout is changed with `BENCH_PROXY_CPUSET`, `BENCH_API_CPUSET`, `BENCH_FRONTEND_CPUSET`, `BENCH_BROWSER_CPUSET` and the matching `BENCH_*_MEMORY` variables; the recorded layout then identifies the conditions of the run.

Runs are comparable only under the same conditions: one frontend stack at a time, the host on mains power with a fixed power plan, and no other containers or heavy applications running. The rest of the Docker VM, including the Docker daemon, is not pinned.

Every implementation marks the page title (`elementtiming="nir3-title"`) and the main image or first card image (`elementtiming="nir3-media"`) of the canonical pages, experiment B and the islands series. The browser Element Timing API reports when these business elements are painted, independently of loading UI or skeletons.

The benchmark checks application behavior and comparable experiment conditions. It does not establish general production readiness. Network checks observe actual browser traffic, and server API adapters restrict requests to their configured origin; there is no operating-system-level egress isolation.

## Measurement protocol

Measurements use the pinned Chromium of the Linux runner, driven through Playwright and the Chrome DevTools Protocol, on the production stack behind the reverse proxy. Metrics come directly from browser APIs: Navigation Timing, Paint Timing, Largest Contentful Paint, Element Timing, Long Tasks, Layout Instability and Resource Timing. Observers are installed before any page script; readiness is detected inside the page.

| Metric                       | Definition                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TTFB                         | `responseStart` of the document                                                                                                                                                 |
| FCP, LCP                     | First Contentful Paint; Largest Contentful Paint with its element                                                                                                               |
| Title, media                 | Element Timing render time of `nir3-title` and `nir3-media`                                                                                                                     |
| Readiness                    | B: `data-ready="true"` on the B app; islands: the last `nir3:island-ready` mark; product: `data-ready` of the purchase panel; other pages: both Element Timing elements painted |
| Visible to ready             | Readiness minus title paint: how long visible content is not yet interactive; zero or negative when content becomes interactive no later than it is painted                     |
| TBT, long tasks              | Long tasks starting after FCP and up to 2 s after readiness; blocking time is the sum of their durations above 50 ms                                                            |
| JavaScript and transfer size | Resource Timing `transferSize` and `decodedBodySize` of scripts, and of all resources with the document                                                                         |
| CLS                          | Layout shifts without recent input; a correctness control                                                                                                                       |

| Condition | Value                                                                                                                       |
| --------- | --------------------------------------------------------------------------------------------------------------------------- |
| Desktop   | 1440×900, no throttling                                                                                                     |
| Mobile    | 390×844, CPU slowed 4× and network emulated as Slow 4G (150 ms latency, 1.6 Mbit/s down, 750 kbit/s up)                     |
| Cold      | New browser context and cleared HTTP cache for every navigation                                                             |
| Warm      | Second navigation in the same context after one navigation to the page                                                      |
| Order     | Every repetition runs all cells in a seeded random order; the server receives three warm-up requests per route before a run |

Chromium applies the emulated latency and bandwidth while the response body is received, not before the response headers. In the mobile profile TTFB therefore shows the server time only, while `responseEnd`, paints and readiness include the emulated network.

Summaries report the median, quartiles, interquartile range, minimum, maximum and count per cell. Navigations with a page error or without readiness within 60 s are counted and excluded from the statistics.
