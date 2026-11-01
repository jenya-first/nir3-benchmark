FROM node:24.21.0-alpine AS manifests
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM node:24.21.0-alpine AS build
ARG VITE_API_ORIGIN=/api
ARG VITE_DATASET_VERSION=1.0.1
ENV VITE_API_ORIGIN=$VITE_API_ORIGIN VITE_DATASET_VERSION=$VITE_DATASET_VERSION
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=manifests /manifests ./
RUN npm ci --workspaces --include-workspace-root
COPY apps/react-vite apps/react-vite
COPY packages/contracts packages/contracts
COPY packages/styles packages/styles
COPY packages/benchmark-shared packages/benchmark-shared
RUN npm run build --workspace @nir3/react-vite

FROM nginx:1.27.5-alpine AS runtime
COPY infra/react-vite-server.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/apps/react-vite/dist /usr/share/nginx/html
EXPOSE 80
