FROM node:24.21.0-alpine AS manifests
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM node:24.21.0-alpine AS build
ARG PUBLIC_API_ORIGIN=http://127.0.0.1:8080/api
ARG PUBLIC_ASSET_ORIGIN=http://127.0.0.1:8080
ENV PUBLIC_API_ORIGIN=$PUBLIC_API_ORIGIN PUBLIC_ASSET_ORIGIN=$PUBLIC_ASSET_ORIGIN
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=manifests /manifests ./
RUN npm ci --workspaces --include-workspace-root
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
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json ./
COPY --from=manifests /manifests ./
# The server bundle includes workspace modules; only Astro's npm dependencies are needed.
RUN npm ci --omit=dev --workspace @nir3/astro && npm cache clean --force
COPY --from=build /workspace/apps/astro/dist apps/astro/dist
EXPOSE 4321
CMD ["node", "apps/astro/dist/server/entry.mjs"]
