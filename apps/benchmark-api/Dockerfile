FROM node:24.21.0-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/benchmark-api/package.json apps/benchmark-api/package.json
COPY apps/astro/package.json apps/astro/package.json
COPY apps/react-vite/package.json apps/react-vite/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/fixtures/package.json packages/fixtures/package.json
COPY packages/styles/package.json packages/styles/package.json
COPY packages/test-kit/package.json packages/test-kit/package.json
COPY packages/benchmark-shared/package.json packages/benchmark-shared/package.json
RUN npm install --global npm@11.5.2 \
    && npm ci --workspaces --include-workspace-root \
    && mkdir -p apps/benchmark-api/node_modules
COPY apps/benchmark-api apps/benchmark-api
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/benchmark-api

FROM node:24.21.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4100
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY --from=build /workspace/node_modules node_modules
COPY --from=build /workspace/apps/benchmark-api/package.json apps/benchmark-api/package.json
COPY --from=build /workspace/apps/benchmark-api/node_modules apps/benchmark-api/node_modules
COPY --from=build /workspace/packages packages
COPY --from=build /workspace/apps/benchmark-api/dist apps/benchmark-api/dist
COPY --from=build /workspace/packages/fixtures/dist packages/fixtures/dist
EXPOSE 4100
CMD ["node", "apps/benchmark-api/dist/server.js"]
