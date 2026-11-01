FROM node:24.21.0-alpine AS manifests
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM node:24.21.0-alpine AS build
ARG NEXT_PUBLIC_API_ORIGIN=/api
ARG PUBLIC_ORIGIN=http://127.0.0.1:8080
ARG BENCH_DATASET_VERSION=1.0.1
ENV NEXT_PUBLIC_API_ORIGIN=$NEXT_PUBLIC_API_ORIGIN PUBLIC_ORIGIN=$PUBLIC_ORIGIN \
    BENCH_DATASET_VERSION=$BENCH_DATASET_VERSION
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=manifests /manifests ./
RUN npm ci --workspaces --include-workspace-root
COPY apps/next apps/next
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
COPY packages/styles packages/styles
COPY packages/benchmark-shared packages/benchmark-shared
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/next

FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /workspace
# Standalone output contains the server and its traced dependencies only.
COPY --from=build /workspace/apps/next/.next/standalone ./
COPY --from=build /workspace/apps/next/.next/static apps/next/.next/static
EXPOSE 3000
CMD ["node", "apps/next/server.js"]
