# Testing rules

| Layer                                     | Tool                             | Location                               | Command                                 |
| ----------------------------------------- | -------------------------------- | -------------------------------------- | --------------------------------------- |
| Frontend unit (no DOM)                    | Vitest (node)                    | `apps/frontend/tests/unit`             | `pnpm --filter @sci2code/frontend test` |
| Frontend components                       | Vitest + Testing Library (jsdom) | `apps/frontend/tests/components`       | same                                    |
| Browser E2E                               | Playwright                       | `apps/frontend/tests/e2e/browser`      | `pnpm test:e2e:browser`                 |
| Desktop E2E                               | Playwright `_electron`           | `apps/frontend/tests/e2e/desktop`      | `pnpm test:e2e:desktop`                 |
| Backend unit/integration/api/contracts    | Vitest + SWC                     | `apps/backend/tests/*`                 | `pnpm --filter @sci2code/backend test`  |
| Extension host logic + protocol contracts | Vitest                           | `apps/sci2code/tests/{unit,contracts}` | `pnpm --filter sci2code test`           |
| Extension host in VS Code                 | `@vscode/test-cli` (mocha)       | `apps/sci2code/tests/extension-host`   | `pnpm test:extension`                   |

- Test real behaviour; do not write tests for functionality that does not exist.
- E2E tests run against the production build (`pnpm build` first; Turbo does this for
  `pnpm test:e2e`).
- Backend tests use a temporary SQLite database (`tests/fixtures/test-config.ts`); they must not
  require Docker or network services.
- Keep host logic testable without the host: put pure logic in modules that do not import
  `vscode`/`electron` (e.g. `webview-html.ts`, `message-router.ts`) and unit test it with Vitest.
- Prefer accessible locators (`getByRole`, `getByText`) in Playwright; use `data-testid` only for
  values without an accessible name.
