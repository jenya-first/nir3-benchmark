# NIR3 Framework Benchmark

Deterministic monorepo for comparing idiomatic frontend-framework implementations and controlled rendering modes. The current reference application uses Astro 5 with server-rendered HTML and small React islands.

## Requirements

- Node.js 22.14.0 and npm 11.5.2;
- Docker with Compose for the production topology.
- Playwright Chromium for browser and visual verification.

## Local development

```bash
npm ci
npm run build --workspace @nir3/fixtures
npm run dev --workspace @nir3/benchmark-api
npm run dev --workspace @nir3/astro
```

The API listens on `http://127.0.0.1:4100`; Astro listens on `http://127.0.0.1:4321`.

## Verification

```bash
npm run typecheck
npm test
npm run build
npm run fixtures:validate
npm run format:check
docker compose -f infra/compose.yaml up --build --wait
ASTRO_ORIGIN=http://127.0.0.1:8080 npm run verify:render-modes
ASTRO_ORIGIN=http://127.0.0.1:8080 npm run performance:smoke
npm run e2e
npm run visual
docker compose -f infra/compose.yaml down --volumes
```

Production Compose exposes the reverse proxy at `http://127.0.0.1:8080`. API JSON is available below `/api/`; `/assets/` and `/design/` are served by the dedicated immutable asset service.

## Playwright

Install the pinned browser after `npm ci`:

```bash
npx playwright install chromium
```

Browser tests use `http://127.0.0.1:8080` by default. Override it with `PLAYWRIGHT_BASE_URL`. Golden screenshots are committed per operating system because native font rendering differs. They must only be regenerated after an intentional visual review:

```bash
npm run visual:update
```

CI installs Chromium with system dependencies, starts the production Compose stack, and runs both E2E and visual suites against the reverse proxy.

## Canonical pages

- `/` — idiomatic static home;
- `/catalogs` — idiomatic static catalog list;
- `/showcases/motor-oils` — idiomatic SSR showcase;
- `/products/synthetic-oil-5w30` — idiomatic SSR product with islands;
- `/benchmark/rendering/{ssg,ssr,csr}` — controlled rendering-mode comparison using one React tree.

The fixed dataset is documented in [docs/DATASET.md](docs/DATASET.md). Legacy projects under `old_projects/` are reference material only and never participate in build or runtime.
