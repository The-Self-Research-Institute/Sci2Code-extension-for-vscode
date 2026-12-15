---
name: verify-changes
description: Run the right Sci2Code validation commands for the files that changed (lint, type-check, unit, E2E, extension-host, architecture). Use before declaring any change done.
---

# Verify changes

1. Always run the fast gate from the repository root:

   ```bash
   pnpm check   # format:check, lint, typecheck, build, test, verify:architecture
   ```

2. Then add the slower suites that match what changed:

   | Changed                                             | Also run                                                                                                                    |
   | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
   | `apps/frontend/src/**`, `apps/frontend/packages/**` | `pnpm test:e2e:browser` and `pnpm test:extension`                                                                           |
   | `apps/frontend/electron/**`                         | `pnpm test:e2e:desktop`                                                                                                     |
   | `apps/sci2code/**`                                  | `pnpm test:extension`                                                                                                       |
   | `apps/backend/**`                                   | backend tests are in `pnpm check`; for Docker-relevant changes `docker build -f deploy/docker/backend.Dockerfile .`         |
   | `deploy/**`                                         | `docker compose --env-file .env.example -f deploy/compose/compose.prod.yaml config --quiet` and the matching `docker build` |

3. First-time setup for browser/desktop E2E:
   `pnpm --filter @sci2code/frontend exec playwright install chromium`.

4. Report exactly which commands ran and their results. Never report a check as passing if it
   was not executed.
