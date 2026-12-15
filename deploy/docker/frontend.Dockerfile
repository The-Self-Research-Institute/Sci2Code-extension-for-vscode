# syntax=docker/dockerfile:1
# Browser deployment of the shared frontend build, served by unprivileged nginx.
# This is the same `vite build` output that Electron and the Sci2Code webview consume.
# Build context: repository root.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV CI=true
RUN npm install --global pnpm@10.34.10
WORKDIR /repo

FROM base AS fetch
COPY pnpm-lock.yaml pnpm-workspace.yaml .pnpmfile.cjs ./
RUN pnpm fetch

FROM fetch AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile --filter "@sci2code/frontend..."
# Web build only: Electron main/preload bundles are desktop artefacts, not part of this image.
RUN pnpm --filter @sci2code/frontend run build:web

FROM nginxinc/nginx-unprivileged:1.28-alpine AS runtime
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /repo/apps/frontend/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --quiet --spider http://127.0.0.1:8080/healthz || exit 1
