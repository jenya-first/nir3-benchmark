FROM node:22.14.0-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/astro/package.json apps/astro/package.json
RUN npm ci --workspace @nir3/astro --include-workspace-root
COPY apps/astro apps/astro
COPY assets/generated assets/generated
COPY assets/design assets/design
RUN npm run build --workspace @nir3/astro

FROM node:22.14.0-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps/astro/package.json apps/astro/package.json
RUN npm ci --omit=dev --workspace @nir3/astro --include-workspace-root
COPY --from=build /workspace/apps/astro/dist apps/astro/dist
EXPOSE 4321
CMD ["node", "apps/astro/dist/server/entry.mjs"]
