import { contextBridge, ipcRenderer } from 'electron';

import {
  DESKTOP_BRIDGE_KEY,
  DESKTOP_IPC_CHANNELS,
  isHostInfo,
  type DesktopBridge,
} from '@sci2code/platform-bridge';

/**
 * Runs in a sandboxed, context-isolated preload. Exposes a minimal typed API; the renderer never
 * gets `ipcRenderer`, Node.js or Electron objects.
 */
const bridge: DesktopBridge = {
  async getHostInfo() {
    const result: unknown = await ipcRenderer.invoke(DESKTOP_IPC_CHANNELS.getHostInfo);
    if (!isHostInfo(result)) {
      throw new Error('Invalid host info received from the main process');
    }
    return result;
  },
};

contextBridge.exposeInMainWorld(DESKTOP_BRIDGE_KEY, bridge);
