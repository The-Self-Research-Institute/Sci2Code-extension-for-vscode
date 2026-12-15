# License status

## Project license

Sci2Code is licensed under the **MIT License**, Copyright (c) 2025-2026 The Self Research
Institute. The license text in [LICENSE.md](LICENSE.md) is retained unchanged from the previous
implementation and applies to the whole repository. Every workspace package declares
`"license": "MIT"` and `"private": true`.

## Retained legal and governance files

| File                                  | Status                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LICENSE.md`                          | Unchanged; authoritative project license.                                                                                                                                                                     |
| `THIRD_PARTY_NOTICES.md`              | Unchanged. **Describes the previous implementation's dependency tree** (generated 08/20/26 for revision `2e6d0c3`). It does not reflect the rebuilt monorepo and must be regenerated before the next release. |
| `CODE_OF_CONDUCT.md`, `GOVERNANCE.md` | Unchanged.                                                                                                                                                                                                    |
| `citation.cff`                        | Unchanged; cites the published 1.0.12 release. Update `version`/`date-released` at the next release.                                                                                                          |
| `SECURITY.md`, `CONTRIBUTING.md`      | Policies unchanged; only paths and development commands were updated for the new layout.                                                                                                                      |

## Third-party dependencies of the rebuild

Production dependency licenses (`pnpm licenses list --prod`, 2026-12-14):

| License                             | Packages |
| ----------------------------------- | -------- |
| MIT                                 | 135      |
| Apache-2.0                          | 10       |
| ISC                                 | 10       |
| BSD-3-Clause                        | 2        |
| 0BSD                                | 1        |
| (MIT OR WTFPL)                      | 1        |
| (BSD-2-Clause OR MIT OR Apache-2.0) | 1        |

All are permissive and compatible with distributing Sci2Code under MIT. Development-only tools
(Electron, Playwright, VS Code test tooling, etc.) are not shipped in the server images; Electron
will be redistributed once desktop packaging is added, at which point its notices must be
included.

## Distributed artefacts

| Artefact                    | Notices to include                                                                                                               |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| VS Code extension (`.vsix`) | `LICENSE.md` (copied in by `pnpm --filter sci2code package`); third-party notices for the bundled frontend (React, React Router) |
| Frontend image (nginx)      | Notices for the bundled frontend dependencies                                                                                    |
| Backend image               | Notices for the backend production dependencies                                                                                  |
| Desktop app                 | Not packaged yet                                                                                                                 |

## Open actions before the next release

1. Regenerate `THIRD_PARTY_NOTICES.md` for the new dependency set.
2. Update `citation.cff` with the new version and release date.
3. Decide the Marketplace version for the rebuilt extension (currently `2.0.0`; the Marketplace
   requires a version greater than the published 1.0.12).
