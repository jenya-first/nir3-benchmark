# NIR3 framework benchmark

## Research idea

The project compares frontend frameworks using a reconstructed oil-store interface, fixed local data and repeatable scenarios. It separates two experiments: framework-native implementations (A) and controlled rendering modes (B). Their results must be reported separately because they answer different questions.

Implemented applications are Astro 7.3.8, React + Vite 8.3.4 and Next.js 16.4.3. All of them use React 19.3.0 and Node.js 24.21.0. SvelteKit and Nuxt are the remaining participants. Each implementation is described in `docs/frameworks/`.

## Experiment A: framework-native implementations

Each implementation uses the same pages, content, visual design and user scenarios, with rendering approaches appropriate to its framework.

| Scenario | Canonical route                | Astro                                 | React + Vite | Next.js                                     |
| -------- | ------------------------------ | ------------------------------------- | ------------ | ------------------------------------------- |
| Home     | `/`                            | SSG, no application JavaScript        | CSR          | SSG, Server Components                      |
| Catalogs | `/catalogs`                    | SSG, no hydration                     | CSR          | SSG, Server Components                      |
| Showcase | `/showcases/motor-oils`        | SSR with progressive enhancement      | CSR          | SSR, Client Component filter form           |
| Product  | `/products/synthetic-oil-5w30` | SSR with purchase and gallery islands | CSR          | SSR, gallery and purchase Client Components |

The showcase supports filters, sorting and pagination; the URL query is the source of its state. Product interactions include gallery navigation, variant selection and a cart persisted in browser storage under `nir3-cart-v1`. Local interactions do not request API data.

Initial data requests of the canonical pages, counted as server / browser endpoint requests:

| Scenario | Astro | React + Vite | Next.js |
| -------- | ----- | ------------ | ------- |
| Home     | 0 / 0 | 0 / 0        | 0 / 0   |
| Catalogs | 0 / 0 | 0 / 1        | 0 / 0   |
| Showcase | 1 / 0 | 0 / 1        | 1 / 0   |
| Product  | 2 / 0 | 0 / 2        | 2 / 0   |

Server-rendered implementations show the main content without JavaScript; the CSR implementation shows only its shell. Product and recommendation requests run in parallel in every implementation. Next.js client navigation additionally fetches the RSC payload of the target route; links never prefetch.

## Experiment B: controlled rendering modes

Within one framework, the rendering-mode routes use one component tree, the same styles, handlers and API endpoint. Only the place and time of initial rendering and of the first data request differ. All modes start from the canonical input: `motor-oils`, page 1, 24 products, `price-asc`, no filters. Direct entry with a query is normalized to this input; filtered deep links belong to experiment A. Subsequent filtering, sorting, pagination and history navigation use the same client code.

| Mode | Initial HTML   | Server / browser data requests |
| ---- | -------------- | ------------------------------ |
| SSG  | 24 products    | 0 / 0                          |
| SSR  | 24 products    | 1 / 0                          |
| CSR  | Fixed skeleton | 0 / 1                          |

| Framework    | Routes                                     |
| ------------ | ------------------------------------------ |
| Astro        | `/benchmark/rendering/{ssg,ssr,csr}`       |
| React + Vite | `/benchmark/rendering/csr` (CSR reference) |
| Next.js      | `/benchmark/rendering/{ssg,ssr,csr}`       |

Ready business DOM and the canonical action sequence are compared across modes and frameworks, excluding only predefined diagnostic attributes.

## Shared implementation and topology

Production Compose runs the selected application, a Fastify API, local asset serving and an Nginx reverse proxy. The public origin is `http://127.0.0.1:8080`; browser API calls use `/api/`, images use `/assets/`, and design resources use `/design/`. Every application is measured through the same production delivery: HTTP compression off, API responses `no-store` and unbuffered, hashed frontend files immutable.

- `packages/contracts`: OpenAPI schema and generated TypeScript types.
- `packages/fixtures`: fixed dataset, validation and integrity metadata; server/build use only.
- `packages/styles`: shared CSS.
- `packages/benchmark-shared`: browser-safe API helpers, query handling, cart, money formatting and home content; no framework runtime dependency.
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

The benchmark checks application behavior and comparable experiment conditions. It does not establish general production readiness. Network checks observe actual browser traffic, and server API adapters restrict requests to their configured origin; there is no operating-system-level egress isolation. A complete comparison additionally requires implementing the remaining frameworks and collecting measurements under one protocol.
