# React + Vite

React + Vite is the client-side rendering baseline. The production HTML is an empty application shell; React renders all pages in the browser with `createRoot`. There is no SSG, SSR, prerendering or Express server.

## Versions

- React 19.3.0, React DOM 19.3.0;
- Vite 8.3.5;
- React Router 8.4.0 in declarative mode;
- Node.js 24.21.0 for the build.

The router provides browser history and nested URLs without server rendering or route data prefetching. No query, state or UI framework is used.

## Experiment A routes

| Route                          | Initial data                                       | Initial browser data requests |
| ------------------------------ | -------------------------------------------------- | ----------------------------- |
| `/`                            | Shared static home content in the bundle           | 0                             |
| `/catalogs`                    | Browser API request after a fixed loading UI       | 1                             |
| `/catalogs/:slug`              | Browser API request; auxiliary page                | 1                             |
| `/showcases/motor-oils`        | Browser API request for the URL query              | 1                             |
| `/products/synthetic-oil-5w30` | Product and recommendations, two parallel requests | 2                             |

Server data requests are 0 for every route. Without JavaScript, every route shows only the shell and no business content.

Showcase state comes from the URL and uses the shared query parser and serializer, with 24 products per page by default. Filters, sort and pagination update browser history; obsolete requests are aborted and their results ignored. The product page is rendered only after both responses succeed. These routes display explicit loading and error states and have no retries, polling or background refetch.

UI components are local to the application and use shared styles and business logic. Gallery and purchase use the `nir3:variant-image` event; cart state uses the shared reducer and the `nir3-cart-v1` storage key. Gallery, variant and cart interactions make no API requests. Fixtures are not bundled into the application.

## Experiment B route

`/benchmark/rendering/csr` is the CSR reference for experiment B. It is a local port of the Astro `ShowcaseModeApp` with the same business DOM, controls, skeleton, canonical input and actions, and uses the shared mode styles. Its initial HTML is the empty Vite shell, followed by the skeleton and one browser request for 24 products. Direct entry with a query is normalized to the canonical input; subsequent actions use history. The B component is separate from the experiment A showcase UI.

## Islands series

`/benchmark/islands/:variant` shows a loading UI, requests the showcase from the browser with `delay=0` and renders the cards and their `IslandAction` components as part of the single client application. The islands styles are included in the application CSS bundle.

## Environment

| Variable               | Production value |
| ---------------------- | ---------------- |
| `VITE_API_ORIGIN`      | `/api`           |
| `VITE_DATASET_VERSION` | `1.0.1`          |

Values are embedded at build time. Browser API requests go through the shared API client.

## Delivery

`infra/compose.react-vite.yaml` adds the `react-vite` service and switches the reverse proxy to it; Astro is excluded from the dependency graph. Nginx serves the production `dist` with SPA fallback; missing scripts, images and API paths return real errors. Vite files use `/_frontend/`, while shared images keep `/assets/` and `/design/`.

HTTP compression is off, frontend proxy buffering uses the Nginx default, API buffering is off and API responses are `no-store`. HTML uses `public, max-age=0`; hashed frontend files use `public, max-age=31536000, immutable`, as in the Astro Node adapter. Measurements use this production delivery, not Vite dev or preview.

## Running

Start the production stack with React instead of the current frontend:

```bash
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml -f infra/compose.next.yaml -f infra/compose.sveltekit.yaml -f infra/compose.nuxt.yaml stop astro next sveltekit nuxt
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml up -d --build --wait
```

The public origin stays `http://127.0.0.1:8080`. To return to Astro:

```bash
docker compose -f infra/compose.yaml -f infra/compose.react-vite.yaml stop react-vite
docker compose -f infra/compose.yaml up -d --build --wait
```

For local development, build fixtures and start the API as for Astro, then run `npm run dev --workspace @nir3/react-vite`. Vite listens at `http://127.0.0.1:5173`, proxies `/api` to the local API and serves `/assets` and `/design` from the shared local directories. This path does not require Docker.

## Checks

The application-specific browser checks run in the pinned Linux/Chromium image:

```bash
docker build -f infra/acceptance.Dockerfile -t nir3-acceptance:react-vite .
docker run --rm --network host --ipc=host -v "$PWD/artifacts:/workspace/artifacts" -v "$PWD/test-results:/workspace/test-results" nir3-acceptance:react-vite npm run test:browser --workspace @nir3/react-vite
```

They cover the CSR shell, behavior without JavaScript, API counts, auxiliary navigation, showcase URL, history and ordering, request cancellation, product and cart scenarios and the 12 shared visual references. Product interaction tests are shared with Astro; CSR assertions wait for API readiness.

`npm run verify:stage -- --target react-vite` runs the complete acceptance. It uses the latest passing Astro run with the same lockfile, dataset and assets, and compares the B canonical state and all canonical actions against it. It also checks zero server data requests for CSR HTML, the client module boundary, initial browser API counts and cold-navigation resource sizes.
