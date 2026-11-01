FROM node:24.21.0-alpine AS manifests
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM node:24.21.0-alpine AS build
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=manifests /manifests ./
RUN npm ci --workspaces --include-workspace-root
COPY apps/benchmark-api apps/benchmark-api
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/benchmark-api

FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4100
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json ./
COPY --from=manifests /manifests ./
RUN npm ci --omit=dev --workspace @nir3/benchmark-api && npm cache clean --force
COPY --from=build /workspace/apps/benchmark-api/dist apps/benchmark-api/dist
COPY --from=build /workspace/packages/fixtures/dist packages/fixtures/dist
EXPOSE 4100
CMD ["node", "apps/benchmark-api/dist/server.js"]
