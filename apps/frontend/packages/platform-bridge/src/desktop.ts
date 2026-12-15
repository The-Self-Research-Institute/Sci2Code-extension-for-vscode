import { isRecord } from './guards';

import type { HostInfo } from './protocol';

/**
 * Contract between the Electron preload script and the renderer.
 *
 * The preload script exposes exactly this object on `window[DESKTOP_BRIDGE_KEY]` through
 * `contextBridge`; the renderer never receives raw `ipcRenderer` access.
 */
export const DESKTOP_BRIDGE_KEY = 'sci2codeDesktop';

/** IPC channels handled by the Electron main process. */
export const DESKTOP_IPC_CHANNELS = {
  getHostInfo: 'sci2code:host-info',
} as const;

export interface DesktopBridge {
  getHostInfo(): Promise<HostInfo>;
}

export function isDesktopBridge(value: unknown): value is DesktopBridge {
  return isRecord(value) && typeof value['getHostInfo'] === 'function';
}
