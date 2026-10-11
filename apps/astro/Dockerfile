FROM node:24.21.0-alpine AS build
ARG PUBLIC_API_ORIGIN=http://127.0.0.1:8080/api
ARG PUBLIC_ASSET_ORIGIN=http://127.0.0.1:8080
ENV PUBLIC_API_ORIGIN=$PUBLIC_API_ORIGIN PUBLIC_ASSET_ORIGIN=$PUBLIC_ASSET_ORIGIN
WORKDIR /workspace
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/astro/package.json apps/astro/package.json
COPY apps/benchmark-api/package.json apps/benchmark-api/package.json
COPY apps/react-vite/package.json apps/react-vite/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/fixtures/package.json packages/fixtures/package.json
COPY packages/styles/package.json packages/styles/package.json
COPY packages/test-kit/package.json packages/test-kit/package.json
COPY packages/benchmark-shared/package.json packages/benchmark-shared/package.json
RUN npm install --global npm@11.5.2 \
    && npm ci --workspaces --include-workspace-root \
    && mkdir -p apps/astro/node_modules
COPY apps/astro apps/astro
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
COPY packages/styles packages/styles
COPY packages/benchmark-shared packages/benchmark-shared
COPY assets/generated assets/generated
COPY assets/design assets/design
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/astro

FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
WORKDIR /workspace
COPY --from=build /workspace/node_modules node_modules
COPY --from=build /workspace/apps/astro/package.json apps/astro/package.json
COPY --from=build /workspace/apps/astro/node_modules apps/astro/node_modules
COPY --from=build /workspace/packages packages
COPY --from=build /workspace/apps/astro/dist apps/astro/dist
EXPOSE 4321
CMD ["node", "apps/astro/dist/server/entry.mjs"]
