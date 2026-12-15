# Backend modules

Business modules live here, one folder per bounded context (for example `src/modules/<name>/`).
None exist yet: this foundation intentionally ships without product functionality.

Conventions for new modules:

- A module exposes a NestJS `<name>.module.ts` and keeps controllers, services and internal types
  inside its folder.
- Modules communicate through exported services or events, never by importing another module's
  internals.
- Persistence goes through `@sci2code/database` (repositories), HTTP shapes through
  `@sci2code/contracts`.
- Register HTTP-facing modules in `src/app.module.ts`; register job processors in
  `worker/worker.module.ts`.
