FROM node:24.21.0-bookworm AS node-runtime
WORKDIR /workspace
COPY apps apps
COPY packages packages
# Keep only workspace manifests, so dependency layers do not depend on the set of workspaces.
RUN find apps packages -mindepth 2 -maxdepth 2 -name package.json \
    -exec sh -c 'mkdir -p "/manifests/$(dirname "$1")" && cp "$1" "/manifests/$1"' _ {} \;

FROM mcr.microsoft.com/playwright:v1.55.1-noble
COPY --from=node-runtime /usr/local/ /usr/local/
WORKDIR /workspace
RUN npm install --global npm@11.5.2
COPY package.json package-lock.json tsconfig.base.json ./
COPY --from=node-runtime /manifests ./
RUN npm ci
COPY . .
ENV CI=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080
CMD ["npx", "playwright", "test"]
