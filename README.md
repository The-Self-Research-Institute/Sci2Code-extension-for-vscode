# Sci2Code

Sci2Code connects scientific literature with software development. This repository contains the
**rebuilt Sci2Code platform**: a monorepo with one React frontend (browser, desktop app and VS Code
webview), a NestJS backend, and the Sci2Code VS Code extension.

> **Status:** architectural foundation only. No product features (authentication, Zotero
> integration, library management, PDF handling, …) are implemented yet. The previously published
> extension (1.0.12) is documented in [CHANGELOG.md](CHANGELOG.md).

## Repository layout

```text
apps/
  frontend/                  Shared React application + Electron host
    src/                     React app (one source tree for every host)
      app/ hooks/ layouts/ routes/
      platform/              PlatformAdapter, factory, browser/ desktop/ vscode/ adapters
    electron/                Electron main/, preload/, ipc/ (desktop host process)
    packages/platform-bridge Validated message protocol shared by renderer, Electron and extension
    tests/                   unit/ components/ e2e/{browser,desktop}/ fixtures/
  backend/                   NestJS modular monolith
    src/                     main.ts (API), worker.main.ts, config/, infrastructure/, modules/
    worker/                  Worker runtime (Nest application context, no HTTP)
    packages/contracts       Zod wire schemas for the HTTP API
    packages/database        Prisma schemas (postgresql/, sqlite/) + database client factory
    tests/                   unit/ integration/ api/ contracts/ fixtures/
  sci2code/                  VS Code extension host
    src/                     extension.ts, commands/, webview/, messaging/, api/, utils/
    tests/                   unit/ contracts/ extension-host/
deploy/                      docker/ compose/ nginx/ caddy/
scripts/                     Repository checks (verify-architecture.mjs)
.claude/                     Shared Claude Code rules, skills and settings
.github/                     CI workflow, issue and PR templates, CODEOWNERS
```

`docs/` (local documentation) and `CLAUDE.md` (personal agent notes) are git-ignored;
`CLAUDE.example.md` is the tracked template.

## Responsibilities

| App             | Responsibility                                                                                                                                                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/frontend` | All UI code. One React app and **one Vite build** used by the browser deployment, the Electron renderer and the VS Code webview. Host-specific behaviour lives behind `PlatformAdapter`. Also owns the Electron main/preload processes. |
| `apps/backend`  | All server-side functionality for every client: HTTP API (`/api`), a separately runnable background worker, configuration, database infrastructure. Modular monolith; business modules go in `src/modules/`.                            |
| `apps/sci2code` | VS Code extension host: activation, commands, webview hosting (resource URIs, CSP, validated messaging) and packaging of the frontend build into the `.vsix`. Contains no React code.                                                   |

## One frontend build, three hosts

```text
apps/frontend/src ──vite build (once)──► apps/frontend/dist
                                            ├── nginx (browser)       deploy/nginx injects <base href="/">
                                            ├── Electron renderer      served via app://renderer (CSP header)
                                            └── copied verbatim ──► apps/sci2code/media/webview
                                                                     extension injects <base href=asWebviewUri>, CSP + nonce
```

- Vite builds with `base: './'`, so asset URLs are relative and every host supplies its own base
  URL. Browser asset paths are never assumed to work inside the webview.
- At runtime `createPlatform()` (`src/platform/platform.factory.ts`) detects the host from
  injected globals: `acquireVsCodeApi` → VS Code adapter, the preload bridge
  (`window.sci2codeDesktop`) → desktop adapter, otherwise the browser adapter. The browser uses
  history routing; Electron and the webview use hash routing.
- Host communication uses the `@sci2code/platform-bridge` envelope. Every inbound message is
  validated (webview ↔ extension host via `postMessage`; Electron via a typed `contextBridge` API
  backed by `ipcMain.handle`, which also checks the sender origin).
- Electron runs with `contextIsolation`, `sandbox` and no Node integration, and serves the renderer
  through a privileged `app://` protocol confined to `dist/`.
- The webview CSP is `default-src 'none'` with nonce-only scripts and `localResourceRoots` limited
  to `media/webview`.
- `scripts/verify-architecture.mjs` checks that `media/webview` is byte-identical to
  `apps/frontend/dist`. The extension-host test proves the bundle boots in a real VS Code webview
  and completes the handshake.

## Architectural boundaries

Enforced by ESLint (`no-restricted-imports`, `import-x/no-cycle`), package `exports` and Turborepo's
package graph. Details: [.claude/rules/architecture.md](.claude/rules/architecture.md).

- The frontend never imports backend code; the backend never imports frontend, Electron or VS Code
  code.
- Shared React code never imports `vscode`, `electron` or Node built-ins, and only `src/platform`
  touches concrete adapters.
- Electron main/preload never import renderer code; the extension host never imports Electron code
  or frontend sources.
- Workspace packages are imported only through their entry points (no deep imports).

## Workspace packages

| Package                     | Path                                     | Consumed by                    | Build                                          |
| --------------------------- | ---------------------------------------- | ------------------------------ | ---------------------------------------------- |
| `@sci2code/frontend`        | `apps/frontend`                          | `sci2code` (build output only) | Vite + esbuild (Electron)                      |
| `@sci2code/platform-bridge` | `apps/frontend/packages/platform-bridge` | frontend, Electron, `sci2code` | none (TypeScript source, bundled by consumers) |
| `@sci2code/backend`         | `apps/backend`                           | —                              | Nest CLI (tsc, ESM)                            |
| `@sci2code/contracts`       | `apps/backend/packages/contracts`        | backend (future API clients)   | tsc (ESM)                                      |
| `@sci2code/database`        | `apps/backend/packages/database`         | backend                        | Prisma generate + tsc (ESM)                    |
| `sci2code`                  | `apps/sci2code`                          | — (VS Code Marketplace)        | esbuild                                        |

Planned packages (not created until they have a consumer): frontend `ui`, `design-system`,
`api-client`, `state`, `config`; backend `domain`, `storage`, `integrations`.

## Development setup

Requirements: **Node.js 22.12+**, **pnpm 10.34+** (`npm install --global pnpm@10.34.10`), and
Docker for the PostgreSQL dev database and images.

```bash
pnpm install
cp .env.example .env                    # adjust; never commit .env
pnpm docker:dev:up                      # PostgreSQL on 127.0.0.1:5432
pnpm build
```

| Task                               | Command                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Frontend dev server (browser, HMR) | `pnpm dev:frontend`                                                                                   |
| Desktop app (Vite HMR + Electron)  | `pnpm dev:desktop`                                                                                    |
| API (watch)                        | `pnpm dev:backend` (needs `DATABASE_URL` etc. in the environment; `.env` is not loaded automatically) |
| Worker (watch)                     | `pnpm dev:worker`                                                                                     |
| VS Code extension                  | `pnpm build`, then **Run Sci2Code Extension** (`F5`) in VS Code                                       |

The backend reads its configuration from environment variables only (see `.env.example`). For
local work without Docker use `DATABASE_PROVIDER=sqlite` and `DATABASE_URL=file:./sci2code.db`.

## Commands

| Purpose                                                       | Command                                                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Build everything                                              | `pnpm build`                                                                                      |
| Lint / auto-fix                                               | `pnpm lint` / `pnpm lint:fix`                                                                     |
| Format / check                                                | `pnpm format` / `pnpm format:check`                                                               |
| Type-check                                                    | `pnpm typecheck`                                                                                  |
| Unit, component, integration, API and contract tests (Vitest) | `pnpm test`                                                                                       |
| Browser + Electron E2E (Playwright)                           | `pnpm test:e2e` (first time: `pnpm --filter @sci2code/frontend exec playwright install chromium`) |
| Browser or desktop E2E only                                   | `pnpm test:e2e:browser` / `pnpm test:e2e:desktop`                                                 |
| Extension-host tests (real VS Code)                           | `pnpm test:extension`                                                                             |
| Architecture invariants                                       | `pnpm verify:architecture` (`--require-build` after a build)                                      |
| Everything CI's quality job runs                              | `pnpm check`                                                                                      |
| Package the extension                                         | `pnpm --filter sci2code package`                                                                  |
| Playwright AI agents for Claude Code                          | `pnpm --filter @sci2code/frontend test:agents:init`                                               |

## Docker

Electron and the VS Code extension are client distributions, not server containers.

| Image    | Dockerfile                          | Contents                                                                                             |
| -------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Frontend | `deploy/docker/frontend.Dockerfile` | `vite build` output on unprivileged nginx (`deploy/nginx`)                                           |
| Backend  | `deploy/docker/backend.Dockerfile`  | `pnpm deploy --prod` bundle; runs the API by default, the worker with `node dist/src/worker.main.js` |

```bash
# Production-like stack: PostgreSQL, API, worker, frontend (nginx), Caddy (TLS, /api routing)
cp .env.example .env            # set POSTGRES_PASSWORD and SCI2CODE_DOMAIN
pnpm docker:build
pnpm docker:up                  # https://localhost (Caddy local CA)
pnpm docker:down

# Development dependencies only
pnpm docker:dev:up
pnpm docker:dev:down
```

Health endpoints: `GET /api/health` (liveness) and `GET /api/health/ready` (database readiness,
503 when unavailable).

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main`/`develop` and on pull requests. It has four
jobs: quality (format, lint, type-check, build, Vitest, architecture check), Playwright (browser
and Electron under Xvfb), VS Code extension-host tests, and Docker (Compose validation and both
image builds).

## Key decisions

- **pnpm + Turborepo**, strict TypeScript (`tsconfig.base.json`), one flat ESLint config and
  Prettier for the whole repo.
- **Backend is native ESM** because NestJS 12 ships ESM only.
- **Prisma 7** with driver adapters. PostgreSQL serves deployments; SQLite serves local work and
  tests, which need no external services. Clients are generated at build time. No models exist
  yet.
- **`.pnpmfile.cjs`** drops `@prisma/client`'s optional peers (Prisma CLI, TypeScript) so the
  production backend bundle does not ship the CLI toolchain.
- **Component tests use Vitest + Testing Library.** Playwright's experimental component-testing
  package stopped releasing at 1.62 while Playwright itself is at 1.66, so Playwright is used for
  browser and Electron E2E.

## Contributing, security and license

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md),
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [GOVERNANCE.md](GOVERNANCE.md). Licensed under the
[MIT License](LICENSE.md); see [LICENSE_STATUS.md](LICENSE_STATUS.md) for third-party notice status.
