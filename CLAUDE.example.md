# CLAUDE.md (template)

Copy this file to `CLAUDE.md` (git-ignored) and add personal or machine-specific notes there.
Shared, reviewed guidance lives in `.claude/rules/` (loaded automatically) and
`.claude/skills/`; keep this file short and do not duplicate those rules.

## Project

Sci2Code monorepo: one React frontend for browser, Electron desktop and the VS Code webview
(`apps/frontend`), a NestJS API + worker (`apps/backend`) and the VS Code extension host
(`apps/sci2code`). See `README.md` for commands and `.claude/rules/architecture.md` for
boundaries.

## Before finishing a task

Use the `verify-changes` skill: run `pnpm check` plus the suites relevant to what changed, and
report exactly what ran.

## Local notes

- Node/pnpm location, OS specifics, local database URL, etc.
