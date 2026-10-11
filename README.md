# NIR3 Framework Benchmark

Deterministic monorepo for comparing idiomatic frontend-framework implementations and controlled rendering modes. The current reference application uses Astro 7 with server-rendered HTML and small React islands.

## Requirements

- Node.js 24.21.0 and npm 11.5.2;
- Docker with Compose for the production topology.
- Playwright Chromium for browser and visual verification.

## Verified production start and checks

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

Run these commands from a clean checkout with Node.js 24.21.0, npm 11.5.2 and Docker Compose. On Windows PowerShell with script execution disabled, invoke `npm.cmd` instead of `npm`; for the two smoke commands, set `$env:ASTRO_ORIGIN='http://127.0.0.1:8080'` first. The Docker build runs before any host build and gets its own fixture artifacts. `--no-cache` is for clean-build acceptance; routine rebuilds can use the cache. Production Compose exposes the reverse proxy at `http://127.0.0.1:8080`. API JSON is available below `/api/`; `/assets/` and `/design/` are served by the asset service.

For cross-origin local development, first run `npm run build --workspace @nir3/fixtures`, then start the API with `npm run dev --workspace @nir3/benchmark-api` and Astro with `npm run dev --workspace @nir3/astro` in separate terminals. Astro defaults to `http://localhost:4321`. To use `http://127.0.0.1:4321`, start Astro with `npm run dev --workspace @nir3/astro -- --host 127.0.0.1`. The API listens on `http://127.0.0.1:4100`; both Astro origins were checked in Chromium. It exposes `X-Dataset-Version`, `X-Request-ID` and `Server-Timing` to them. Same-origin production requests go through `/api` on the reverse proxy.

## Playwright

Install the pinned browser after `npm ci`:

```bash
npx playwright install chromium
```

Browser tests use `http://127.0.0.1:8080` by default. Override it with `PLAYWRIGHT_BASE_URL`. The primary visual environment is the pinned Linux/Chromium container in `infra/acceptance.Dockerfile`. It uses Chromium 140.0.7339.186, DPR 1, ru-RU, Europe/Moscow, light colors, reduced motion and full-page capture at 1440×900 or 390×844. The 12 active references cover four default pages, premium showcase and product variant 2. Older Windows references are historical and are not the primary acceptance baseline.

Run the complete production acceptance, including Linux browser tests and machine-readable evidence:

```bash
npm run acceptance
```

Results are saved in `artifacts/acceptance/f05-f08/`; traces and screenshots for failures are in `test-results/`. On Docker Desktop the Linux runner requires host networking enabled to reach the published `127.0.0.1:8080` origin. The runner verifies this prerequisite. It leaves the local production stack running for inspection.

Intentional baseline creation/update is followed by a separate verification run:

```bash
npm run acceptance:update-visual
```

CI runs the same container-based acceptance and uploads its evidence. Network checks passively observe actual browser requests and resource errors; application server API calls enforce the configured internal origin and are logged. This is observed request control, not OS-level egress isolation.

## Data and contract maintenance

```bash
npm run contracts:generate
npm run fixtures:validate
npm run assets:manifest
```

`fixtures:generate` regenerates benchmark fixtures from local source data. `fixtures:export` explicitly downloads legacy source data and is excluded from normal builds, CI and runtime. Intentional dataset or asset changes require reviewing their version, integrity metadata and effects on all implementations and visual references.

## Shared logic

`packages/benchmark-shared` exports explicit browser-safe subpaths for API request/client/query/types/errors, cart, money and home content. Astro env adapters remain in `apps/astro/src/lib/api`; fixtures and repositories stay server/build-only. The package has no Astro, React or Next runtime dependency. Future frameworks must use these modules with their own env adapters. `packages/test-kit` supplies reusable selectors, scenarios and assertions solely for tests.

## Canonical pages

- `/` — idiomatic static home;
- `/catalogs` — idiomatic static catalog list;
- `/showcases/motor-oils` — idiomatic SSR showcase;
- `/products/synthetic-oil-5w30` — idiomatic SSR product with islands;
- `/benchmark/rendering/{ssg,ssr,csr}` — controlled rendering-mode comparison using one React tree.

The research design, dataset, shared implementation and comparison conditions are described in [docs/PROJECT.md](docs/PROJECT.md).

## Repository structure

- `apps/astro/` — Astro pages, React islands and framework-specific adapters.
- `apps/benchmark-api/` — local Fastify API.
- `packages/` — contracts, fixtures, styles, shared runtime logic and test helpers.
- `assets/` — local image and design resources with integrity metadata.
- `infra/` — production topology and reproducible browser-test environment.
- `tests/` — browser scenarios and versioned visual references.
- `tools/` — generation, validation and verification commands.

Public documentation consists of this README and `docs/PROJECT.md`. `AGENTS.md` defines repository rules for coding assistants. Temporary specifications and working documents belong in gitignored `.local/docs/`; generated logs and results belong in gitignored `artifacts/`. Legacy projects under `old_projects/` are local reference material only and never participate in build or runtime.
