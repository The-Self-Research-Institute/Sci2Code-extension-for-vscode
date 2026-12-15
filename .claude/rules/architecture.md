# Architecture rules

The repository root is the only project root. `apps/` contains exactly three applications:
`frontend`, `backend`, `sci2code`. Do not add more top-level apps or nested workspaces.

## Ownership

| Path                                     | Owns                                                                       |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| `apps/frontend/src`                      | The single React application (browser, Electron renderer, VS Code webview) |
| `apps/frontend/src/platform`             | Host detection and adapters (`browser/`, `desktop/`, `vscode/`)            |
| `apps/frontend/electron`                 | Electron main process, preload, IPC handlers                               |
| `apps/frontend/packages/platform-bridge` | Validated host message protocol shared by all hosts                        |
| `apps/backend/src`                       | NestJS HTTP API runtime, config, infrastructure, business modules          |
| `apps/backend/worker`                    | Background worker runtime (same codebase, separate process)                |
| `apps/backend/packages/contracts`        | HTTP wire schemas (Zod) shared with clients                                |
| `apps/backend/packages/database`         | Prisma schemas (PostgreSQL, SQLite) and database access                    |
| `apps/sci2code/src`                      | VS Code extension host (commands, webview hosting, messaging)              |

## Boundaries (enforced by ESLint `no-restricted-imports` and `import-x/no-cycle`)

- Shared React code never imports `vscode`, `electron`, Node built-ins or backend code. It talks to
  the host only through `PlatformAdapter` (`usePlatform()`); only `src/platform/**` may import the
  concrete adapters.
- Electron main/preload never import renderer code (`src/**`) or React.
- The backend never imports frontend, Electron or VS Code code.
- The extension host never imports Electron code or frontend sources; it consumes the frontend
  **build output** (`apps/frontend/dist`, copied to `media/webview`).
- Import workspace packages only through their public entry point; no deep imports into
  `@sci2code/*/src` or `dist`.
- No circular dependencies between modules or packages.

## Single frontend build

React source exists once and `vite build` runs once. Never add a second React app, a second Vite
config or a webview-specific bundle. Host differences belong in a platform adapter, in the host
process (Electron main/preload, extension host) or in deployment config (nginx).

## Host messaging

Every message crossing a process boundary uses the `@sci2code/platform-bridge` envelope and is
validated with its `parse*` functions before use. Add new message types there first, with
contract tests in `apps/sci2code/tests/contracts`.

## Backend

Modular monolith. New business modules go in `apps/backend/src/modules/<name>` (see the README
there). HTTP modules register in `src/app.module.ts`, job processors in `worker/worker.module.ts`.
Do not split into microservices.

## Scope

This is a foundation. Do not add product features (authentication, authorization, Zotero
migration, library management, PDF handling) unless the task explicitly asks for them.
