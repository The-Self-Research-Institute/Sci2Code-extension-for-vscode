# Coding standards

- TypeScript everywhere, strict mode (`tsconfig.base.json`); no `any`, no non-null assertions in
  production code, `unknown` for untrusted input followed by validation.
- Formatting is Prettier's job (`pnpm format`); do not hand-format. Linting: `pnpm lint`.
- Use `import type` for type-only imports. In NestJS code keep value imports for classes used as
  constructor-injected types (decorator metadata needs them).
- The backend and its packages are native ESM (`"type": "module"`): relative imports end in `.js`.
- Frontend, Electron and extension code is bundled (Vite/esbuild): relative imports have no
  extension.
- Configuration comes from validated environment variables (`apps/backend/src/config`); never
  read `process.env` elsewhere in the backend. Never log secret values.
- Never commit secrets, `.env` files, `docs/` or `CLAUDE.md` (all git-ignored).
- Do not edit generated output (`dist/`, `dist-electron/`, `media/webview/`, `src/generated/`).
- Keep the retained legal files (`LICENSE.md`, `THIRD_PARTY_NOTICES.md`, `CODE_OF_CONDUCT.md`,
  `GOVERNANCE.md`, `citation.cff`) unchanged unless the task is about them.
