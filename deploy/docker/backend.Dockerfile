# syntax=docker/dockerfile:1
# NestJS backend image. One image, two runtimes:
#   API    (default): node dist/src/main.js
#   Worker          : node dist/src/worker.main.js   (see deploy/compose/compose.prod.yaml)
# Build context: repository root.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV CI=true
RUN npm install --global pnpm@10.34.10
WORKDIR /repo

# Dependency layer: re-used until the lockfile changes.
FROM base AS fetch
COPY pnpm-lock.yaml pnpm-workspace.yaml .pnpmfile.cjs ./
RUN pnpm fetch

FROM fetch AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile --filter "@sci2code/backend..."
# Builds @sci2code/contracts and @sci2code/database (incl. Prisma client) before the backend.
RUN pnpm --filter "@sci2code/backend..." run build
# Self-contained production bundle: backend dist + production node_modules (workspace packages
# are copied in, not symlinked).
RUN pnpm --filter @sci2code/backend deploy --prod --legacy /out

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.API_PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/src/main.js"]
