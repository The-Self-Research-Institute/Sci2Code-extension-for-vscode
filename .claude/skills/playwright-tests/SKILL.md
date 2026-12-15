---
name: playwright-tests
description: Write, run and debug Playwright tests for the Sci2Code frontend (browser and Electron desktop), including setting up Playwright's AI test agents. Use when adding or fixing E2E coverage.
---

# Playwright tests

Configuration: `apps/frontend/playwright.config.ts`. Two projects run against the production
build of the shared frontend:

- `browser`: `tests/e2e/browser`, served by `vite preview` on port 4173 (started automatically).
- `desktop`: `tests/e2e/desktop`, launches Electron with `_electron.launch({ args: [frontendRoot] })`.

## Run

```bash
pnpm build                                  # E2E always tests built assets
pnpm test:e2e                               # both projects (Turbo builds first)
pnpm --filter @sci2code/frontend exec playwright test --project=browser --ui
pnpm --filter @sci2code/frontend exec playwright show-report
```

## Write

- One spec per user-visible flow; use `getByRole`/`getByText`, `data-testid` only when needed.
- Fail on unexpected console errors in browser specs (see `tests/e2e/browser/smoke.spec.ts`).
- Desktop specs must close the Electron app in `finally`.
- Do not test features that do not exist yet.

## AI test agents (planner / generator / healer)

Playwright can generate Claude Code agent definitions for this project:

```bash
pnpm --filter @sci2code/frontend test:agents:init   # playwright init-agents --loop=claude --project=browser
```

Review the generated files before committing them. `tests/e2e/browser/smoke.spec.ts` is a suitable
seed test (it boots the app and asserts a clean console).
