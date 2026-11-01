FROM node:24.21.0-alpine AS manifests
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM node:24.21.0-alpine AS build
ARG PUBLIC_API_ORIGIN=/api
ARG BENCH_DATASET_VERSION=1.0.1
ENV PUBLIC_API_ORIGIN=$PUBLIC_API_ORIGIN BENCH_DATASET_VERSION=$BENCH_DATASET_VERSION
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=manifests /manifests ./
RUN npm ci --workspaces --include-workspace-root
COPY apps/sveltekit apps/sveltekit
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
COPY packages/styles packages/styles
COPY packages/benchmark-shared packages/benchmark-shared
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/sveltekit

FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /workspace/apps/sveltekit
# The application has no production dependencies: the build bundles the framework and workspace code.
COPY apps/sveltekit/package.json ./
COPY --from=build /workspace/apps/sveltekit/build build
EXPOSE 3000
CMD ["node", "build"]
