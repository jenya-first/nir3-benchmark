FROM node:22.14.0-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/benchmark-api/package.json apps/benchmark-api/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/fixtures/package.json packages/fixtures/package.json
RUN npm ci --workspace @nir3/benchmark-api --include-workspace-root
COPY apps/benchmark-api apps/benchmark-api
COPY packages/contracts packages/contracts
COPY packages/fixtures packages/fixtures
RUN npm run build --workspace @nir3/fixtures && npm run build --workspace @nir3/benchmark-api

FROM node:22.14.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4100
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/benchmark-api/package.json apps/benchmark-api/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/fixtures/package.json packages/fixtures/package.json
RUN npm ci --omit=dev --workspace @nir3/benchmark-api --include-workspace-root
COPY --from=build /workspace/apps/benchmark-api/dist apps/benchmark-api/dist
COPY --from=build /workspace/packages/fixtures/dist packages/fixtures/dist
EXPOSE 4100
CMD ["node", "apps/benchmark-api/dist/server.js"]
