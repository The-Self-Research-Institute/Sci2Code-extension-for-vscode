# Description

Summarise the change, the motivation and the issue it addresses.

Fixes # (issue)

## Affected areas

- [ ] `apps/frontend` (shared React app / Electron host)
- [ ] `apps/backend` (API / worker / backend packages)
- [ ] `apps/sci2code` (VS Code extension host)
- [ ] `deploy/`, CI or repository tooling

## Type of change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] This change requires a documentation update

## How has this been tested?

Describe the tests you ran and how to reproduce them.

## Checklist

- [ ] `pnpm check` passes (format, lint, type-check, build, unit tests, architecture check)
- [ ] E2E (`pnpm test:e2e`) and extension-host tests (`pnpm test:extension`) pass where relevant
- [ ] Architectural boundaries in `.claude/rules/architecture.md` are respected
- [ ] I have added tests that prove my fix is effective or that my feature works
- [ ] I have updated the documentation (README, CHANGELOG) where needed
- [ ] No secrets, `.env` files or local-only files are included
