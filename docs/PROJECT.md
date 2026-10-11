# NIR3 framework benchmark

## Research idea

The project compares frontend frameworks using a reconstructed oil-store interface, fixed local data and repeatable scenarios. It separates two experiments: framework-native implementations (A) and controlled rendering modes (B). Their results must be reported separately because they answer different questions.

Astro 7.3.8 with the Node adapter is the reference implementation; its islands and the React + Vite workspace use the shared React 19.3.0 baseline. The runtime is pinned to Node.js 24.21.0. React + Vite implements home, catalogs, auxiliary categories, showcase and product as CSR. Next.js is planned.

## Experiment A: framework-native implementations

Each implementation uses the same pages, content, visual design and user scenarios, with rendering approaches appropriate to its framework.

| Scenario | Canonical route                | Astro implementation                  |
| -------- | ------------------------------ | ------------------------------------- |
| Home     | `/`                            | SSG, no application JavaScript        |
| Catalogs | `/catalogs`                    | SSG, no hydration                     |
| Showcase | `/showcases/motor-oils`        | SSR with progressive enhancement      |
| Product  | `/products/synthetic-oil-5w30` | SSR with purchase and gallery islands |

The showcase supports filters, sorting and pagination through GET navigation without JavaScript. Product interactions include gallery navigation, variant selection and a cart persisted in browser storage.

The React implementation uses Vite 8.3.4 and declarative React Router 8.4.0 with `createRoot`. Its production HTML is an empty application shell. Home renders shared static content in the browser with zero data API requests; catalogs initially displays a fixed loading UI and makes one browser API request before rendering the same six ordered cards. Auxiliary categories also use the browser API. Without JavaScript, the CSR shell has no business content. Fixtures remain server/build-only and are not bundled into this application.

Showcase makes one initial browser request using the shared URL query parser and serializer. Filters, sort and pagination update browser history; obsolete requests are aborted and their results ignored. Product and recommendations are requested in parallel; the final page is rendered only after both responses succeed. These routes display explicit loading/error states and have no retries, polling or background refetch. UI components are local to each application and use shared styles and business logic. Gallery and purchase retain the reference `nir3:variant-image` event; cart state uses the shared reducer and `nir3-cart-v1` storage key. Local interactions do not request API data.

## Experiment B: controlled rendering modes

The Astro routes below use one React component tree, the same styles, handlers and API endpoint. Initial rendering and the timing of the first data request differ.

| Route                      | Rendering approach               | Initial data        | Initial HTML   | Initial browser API requests |
| -------------------------- | -------------------------------- | ------------------- | -------------- | ---------------------------- |
| `/benchmark/rendering/ssg` | Astro + React SSG with hydration | Build fixtures      | 24 products    | 0                            |
| `/benchmark/rendering/ssr` | Astro + React SSR with hydration | Server API request  | 24 products    | 0                            |
| `/benchmark/rendering/csr` | Astro-hosted React CSR           | Browser API request | Fixed skeleton | 1                            |

CSR here means a React application hosted by Astro. Astro components themselves do not run in the browser. After hydration, all three routes use the same client behavior for filtering, sorting, pagination and browser history navigation.

React + Vite provides one additional CSR reference at `/benchmark/rendering/csr`. It ports the Astro B component locally, preserving business DOM, controls, canonical input, skeleton and actions; it does not add SSG/SSR configurations. Its initial HTML is the empty Vite shell, followed by the same React skeleton and one browser request for 24 products. Direct query entry is normalized; filtered deep links belong to A. This B component is separate from the idiomatic A showcase UI. The shared runner compares its ready DOM and canonical action sequence with Astro B, excluding only predefined diagnostic attributes.

Acceptance targets save exact package/runtime/browser versions, source/lock/data/asset/CSS/visual hashes, production image identities, browser and server API counts, and correctness checks. Cold full navigations record Resource Timing `transferSize`, `encodedBodySize` and `decodedBodySize` through readiness and loading all visible/lazy images. Chromium HTTP cache is cleared before each navigation. These single-run measurements describe transferred resources; they are not statistical framework performance conclusions or speed acceptance thresholds. Generated evidence stays in ignored `artifacts/`.

## Shared implementation and topology

Production Compose runs the selected Astro or React + Vite application, a Fastify API, local asset serving and an Nginx reverse proxy. The public origin is `http://127.0.0.1:8080`; browser API calls use `/api/`, images use `/assets/`, and design resources use `/design/`.

- `packages/contracts`: OpenAPI schema and generated TypeScript types.
- `packages/fixtures`: fixed dataset, validation and integrity metadata; server/build use only.
- `packages/styles`: shared CSS.
- `packages/benchmark-shared`: browser-safe API helpers, query handling, cart, money formatting and home content; no framework runtime dependency.
- `packages/test-kit`: shared test selectors, scenarios and assertions.

Framework-specific environment adapters remain inside applications. Shared runtime modules export explicit TypeScript subpaths, so future applications must support compiling workspace TypeScript. Legacy projects under `old_projects/` are local reference material and do not participate in builds or runtime.

## Dataset and assets

Dataset `1.0.1` uses seed `20260822`. It contains 6 catalogs, 5 showcases and 64 products, including 48 products in `motor-oils`. The default page size is 24. The measured product is `synthetic-oil-5w30`, with two variants, three gallery entries and four recommendations.

The source export was made on 2026-08-29 from public data at `https://test-api.maslo-spb.ru`. The source motor-oil showcase contained 18 products; deterministic numbered variations expand it to the required 48 cards. Other exported products supply the remaining fixtures. The dataset represents controlled benchmark content, not current store inventory.

Runtime and CI use local fixtures and assets without accessing the legacy API. The explicit `fixtures:export` command is reserved for retrieving source data. Dataset and asset versions, SHA-256 hashes, byte sizes and image dimensions are maintained in `packages/fixtures/data/manifest.json` and `assets/manifest.json`.

Images use fixed local WebP files: hero at 1280×720 and 1920×1080, category/showcase at 480×320, cards at 360×360 and galleries at 800×800. Cards and recommendations load lazily; the home hero loads eagerly. The gallery entries contain identical image bytes, and both product variants use the same image. Navigation and variant selection remain distinct interactions.

## Verification and comparison conditions

Automated checks cover contracts, fixtures, types, production builds, initial HTML and API request counts, browser interactions, operation without JavaScript, visual references and observed network requests.

The primary browser environment is pinned in the test Docker image. Visual checks use Linux Chromium, DPR 1, `ru-RU`, `Europe/Moscow`, light colors, reduced motion and full-page captures at 1440×900 and 390×844. Scenarios cover the four canonical pages, the premium-filtered showcase and the second product variant. Exact browser versions and execution conditions are recorded in generated test artifacts.

The benchmark checks application behavior and comparable experiment conditions. It does not establish general production readiness. Network checks observe actual browser traffic, and the server API adapter restricts requests to its configured origin; there is no operating-system-level egress isolation. A complete comparison additionally requires implementing the other frameworks and collecting measurements under the same protocol.

## Reference versions

Reference versions should identify committed source code, the dependency lockfile, dataset and asset integrity metadata, visual references and the measurement environment. The implementation sequence is the Astro reference (G0), React + Vite (G1), then Next.js (G2). Temporary tasks and execution reports are local working materials; machine-generated evidence is stored separately from reader documentation.
