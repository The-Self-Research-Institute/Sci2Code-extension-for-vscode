import type { HostInfo, PlatformKind } from '@sci2code/platform-bridge';

export type { HostInfo, PlatformKind };

/**
 * - `history`: clean URLs; requires server-side SPA fallback (browser deployment).
 * - `hash`: URL fragment routing; required where the document URL is not under our control
 *   (VS Code webview) or there is no server fallback (Electron `app://` protocol).
 */
export type RoutingMode = 'history' | 'hash';

/**
 * The only way shared React code may interact with the environment it runs in.
 * Concrete implementations live in `src/platform/{browser,desktop,vscode}` and are selected at
 * runtime by `createPlatform()`; no other module may import them directly.
 */
export interface PlatformAdapter {
  readonly kind: PlatformKind;
  readonly routing: RoutingMode;
  /** Resolves information about the embedding host. The promise is created once and cached. */
  getHostInfo(): Promise<HostInfo>;
  /** Releases listeners registered by the adapter. */
  dispose(): void;
}
