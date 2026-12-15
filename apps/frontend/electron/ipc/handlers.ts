import { ipcMain } from 'electron';

import { DESKTOP_IPC_CHANNELS, type HostInfo } from '@sci2code/platform-bridge';

/**
 * Registers the IPC handlers backing the preload bridge. Every handler verifies that the
 * request comes from the trusted renderer origin before doing any work.
 */
export function registerIpcHandlers(isTrustedSender: (url: string) => boolean): void {
  ipcMain.handle(DESKTOP_IPC_CHANNELS.getHostInfo, (event): HostInfo => {
    const senderUrl = event.senderFrame?.url ?? '';
    if (!isTrustedSender(senderUrl)) {
      throw new Error('Rejected IPC request from an untrusted frame');
    }
    return { host: 'desktop', hostVersion: process.versions.electron };
  });
}
