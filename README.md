# NIR3 Framework Benchmark

Deterministic monorepo for comparing idiomatic frontend-framework implementations and controlled rendering modes. Implementations share one read-only API, dataset, styles, assets and test scenarios.

| Application       | Document                                                       |
| ----------------- | -------------------------------------------------------------- |
| `apps/astro`      | [docs/frameworks/astro.md](docs/frameworks/astro.md)           |
| `apps/react-vite` | [docs/frameworks/react-vite.md](docs/frameworks/react-vite.md) |
| `apps/next`       | [docs/frameworks/next.md](docs/frameworks/next.md)             |
| `apps/sveltekit`  | [docs/frameworks/sveltekit.md](docs/frameworks/sveltekit.md)   |
| `apps/nuxt`       | [docs/frameworks/nuxt.md](docs/frameworks/nuxt.md)             |

## Requirements

- Node.js 24.21.0 and npm 11.5.2;
- Docker with Compose for the production topology;
- Playwright Chromium for browser and visual verification.

## Production start and checks

```bash
npm ci
docker compose -f infra/compose.yaml build --no-cache
docker compose -f infra/compose.yaml up --no-build --wait -d
npm run fixtures:validate
npm run typecheck
npm test
npm run build
ASTRO_ORIGIN=http://127.0.0.1:8080 npm run verify:render-modes
ASTRO_ORIGIN=http://127.0.0.1:8080 npm run performance:smoke
npm run e2e
docker compose -f infra/compose.yaml down --volumes
```

Run these commands from a clean checkout. On Windows PowerShell with script execution disabled, invoke `npm.cmd` instead of `npm`; for the two smoke commands, set `$env:ASTRO_ORIGIN='http://127.0.0.1:8080'` first. The Docker build runs before any host build and gets its own fixture artifacts. `--no-cache` is for clean-build acceptance; routine rebuilds can use the cache.

The base Compose configuration starts Astro. Each framework document describes how to switch the proxy to its application. Production Compose exposes the reverse proxy at `http://127.0.0.1:8080`. API JSON is available below `/api/`; `/assets/` and `/design/` are served by the asset service.

For local development, first run `npm run build --workspace @nir3/fixtures` and start the API with `npm run dev --workspace @nir3/benchmark-api`. The API listens on `http://127.0.0.1:4100`. Start the selected application as described in its document.

## Playwright

Install the pinned browser after `npm ci`:

```bash
npx playwright install chromium
```

Browser tests use `http://127.0.0.1:8080` by default. Override it with `PLAYWRIGHT_BASE_URL`. The primary visual environment is the pinned Linux/Chromium container in `infra/acceptance.Dockerfile`. It uses Chromium 140.0.7339.186, DPR 1, ru-RU, Europe/Moscow, light colors, reduced motion and full-page capture at 1440×900 or 390×844. The 12 active references cover four default pages, premium showcase and product variant 2. Older Windows references are historical and are not the primary acceptance baseline.

## Acceptance

```bash
npm run verify:stage -- --target astro
npm run verify:stage -- --target react-vite
npm run verify:stage -- --target next
npm run verify:stage -- --target sveltekit
npm run verify:stage -- --target nuxt
```

The runner stops the other frontends, starts the requested production stack and runs contracts, fixtures, typecheck, unit tests, production builds, Linux browser tests, visual comparison and request-count checks. `--target` is required. React + Vite, Next, SvelteKit and Nuxt compare their experiment B results with the latest passing Astro run that has the same lockfile, dataset and assets, so the Astro target runs first. Each run is saved in `artifacts/acceptance/<target>/<run-id>/`, where the run ID is the UTC start time and short commit, with a `-dirty` suffix for uncommitted changes. `summary.md` indicates PASS or FAIL; `checks.json` and `environment.json` hold the machine-readable results. Traces and screenshots for failures are in `test-results/`. Versions, image identities, hashes and logs are saved with the results. Timings and byte sizes are descriptive observations, with no speed ranking gate. The local production stack is left running for inspection.

On Docker Desktop the Linux runner requires host networking enabled to reach the published `127.0.0.1:8080` origin. The runner verifies this prerequisite.

Production services and the browser run on separate CPU sets with memory limits; the default layout needs a Docker VM with 8 CPUs and at least 6 GB of memory. See resource isolation in [docs/PROJECT.md](docs/PROJECT.md) for the layout, the `BENCH_*_CPUSET` and `BENCH_*_MEMORY` overrides and the run conditions.

Intentional creation or update of the visual references is followed by a separate verification run:

```bash
npm run verify:stage -- --target astro --update-visual
```

CI runs the same container-based Astro acceptance and uploads its evidence. Network checks passively observe actual browser requests and resource errors; application server API calls enforce the configured internal origin and are logged. This is observed request control, not OS-level egress isolation.

## Measurements

One command measures one stack and one series; larger campaigns are sequences of such runs:

```bash
npm run measure -- --target <astro|react-vite|next|sveltekit|nuxt> --series <b|islands|a> \
  [--routes ssg,ssr] [--profile desktop,mobile] [--cache cold,warm] \
  [--runs 10] [--seed N] [--label name] [--no-switch] [--build]
```

| Option        | Meaning                                                                                          | Default      |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------ |
| `--target`    | Stack; the runner stops the other frontends, starts this one and checks the resource limits      | required     |
| `--series`    | `b` rendering modes, `islands` islands series, `a` canonical pages                               | required     |
| `--routes`    | Subset of the series routes, for example `ssr,ssr-stream`, `24-heavy,24-heavy-idle` or `product` | all          |
| `--profile`   | `desktop`, `mobile` or both                                                                      | both         |
| `--cache`     | `cold`, `warm` or both                                                                           | both         |
| `--runs`      | Repetitions of every cell                                                                        | 10           |
| `--seed`      | Seed of the random order, to reproduce a run                                                     | current time |
| `--label`     | Suffix of the run directory, for example `pilot`                                                 | none         |
| `--no-switch` | Use the running stack without restarting it                                                      | off          |
| `--build`     | Rebuild the stack images before the run                                                          | off          |

Each run writes `artifacts/measurements/<target>/<run-id>/` with `raw.jsonl` (one line per navigation), `summary.csv` (median, quartiles, IQR, minimum, maximum and count per cell and metric) and `environment.json` (versions, hashes, resource layout, protocol, seed and route list). `npm run measure:summary -- <run directory>` recomputes the summary; `npm run measure:report -- --series b [--label name] [--metrics ttfbMs,titleMs]` combines the latest complete run of every target into one CSV and prints median (IQR) tables. The protocol is described in [docs/PROJECT.md](docs/PROJECT.md).

Examples:

```bash
npm run measure -- --target next --series b --profile mobile --cache cold --runs 3 --label try
npm run measure -- --target astro --series islands --routes 24-heavy,24-heavy-idle --cache cold
npm run measure -- --target sveltekit --series b --routes ssr,ssr-stream,csr --profile mobile
```

## Data and contract maintenance

```bash
npm run contracts:generate
npm run fixtures:validate
npm run assets:manifest
```

`fixtures:generate` regenerates benchmark fixtures from local source data. `fixtures:export` explicitly downloads legacy source data and is excluded from normal builds, CI and runtime. Intentional dataset or asset changes require reviewing their version, integrity metadata and effects on all implementations and visual references.

## Shared logic

`packages/benchmark-shared` exports explicit browser-safe subpaths for API request/client/query/types/errors, cart, money and home content. Fixtures, including the build-time repository for statically generated pages, stay server/build-only. The package uses bundler module resolution: it is consumed by Vite, Turbopack, Nitro and tsx. The package has no framework runtime dependency. Each application uses these modules with its own env adapter. `packages/test-kit` supplies reusable selectors, scenarios and assertions solely for tests.

## Canonical pages

- `/` — home;
- `/catalogs` — catalog list;
- `/showcases/motor-oils` — showcase with filters, sorting and pagination;
- `/products/synthetic-oil-5w30` — product with gallery, variants and cart;
- `/benchmark/rendering/{ssg,ssr,csr}` — controlled rendering-mode comparison;
- `/benchmark/islands/{count}-{load}` — interactive zones with controlled client load.

The research design, dataset and comparison conditions are described in [docs/PROJECT.md](docs/PROJECT.md).

## Repository structure

- `apps/astro/` — Astro pages, React islands and framework-specific adapters.
- `apps/react-vite/` — React + Vite CSR application.
- `apps/next/` — Next.js App Router application.
- `apps/sveltekit/` — SvelteKit application.
- `apps/nuxt/` — Nuxt application.
- `apps/benchmark-api/` — local Fastify API.
- `packages/` — contracts, fixtures, styles, shared runtime logic and test helpers.
- `assets/` — local image and design resources with integrity metadata.
- `infra/` — production topology and reproducible browser-test environment.
- `tests/` — browser scenarios and versioned visual references.
- `tools/` — generation, validation and verification commands.
- `docs/` — project description and one document per framework.

`AGENTS.md` defines repository rules for coding assistants. Temporary specifications and working documents belong in gitignored `.local/docs/`; generated logs and results belong in gitignored `artifacts/`. Legacy projects under `old_projects/` are local reference material only and never participate in build or runtime.
