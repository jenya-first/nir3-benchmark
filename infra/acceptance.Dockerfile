FROM node:24.21.0-bookworm AS node-runtime
FROM mcr.microsoft.com/playwright:v1.55.1-noble
COPY --from=node-runtime /usr/local/ /usr/local/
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
RUN npm install --global npm@11.5.2 && npm ci
COPY . .
ENV CI=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080
CMD ["npx", "playwright", "test"]
