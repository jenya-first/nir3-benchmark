FROM node:24.21.0-alpine AS build
ARG VITE_API_ORIGIN=/api
ARG VITE_DATASET_VERSION=1.0.1
ENV VITE_API_ORIGIN=$VITE_API_ORIGIN VITE_DATASET_VERSION=$VITE_DATASET_VERSION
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
RUN npm install --global npm@11.5.2 && npm ci --workspaces --include-workspace-root
COPY apps/react-vite apps/react-vite
COPY packages/contracts packages/contracts
COPY packages/styles packages/styles
COPY packages/benchmark-shared packages/benchmark-shared
RUN npm run build --workspace @nir3/react-vite

FROM nginx:1.27.5-alpine AS runtime
COPY infra/react-vite-server.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/apps/react-vite/dist /usr/share/nginx/html
EXPOSE 80
