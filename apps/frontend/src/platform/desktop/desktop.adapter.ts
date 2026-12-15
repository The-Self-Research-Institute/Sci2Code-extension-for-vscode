import type { DesktopBridge } from '@sci2code/platform-bridge';

import type { HostInfo, PlatformAdapter } from '../platform.interface';

/** Uses the typed bridge exposed by the Electron preload script (no direct IPC access). */
export function createDesktopAdapter(bridge: DesktopBridge): PlatformAdapter {
  let hostInfo: Promise<HostInfo> | undefined;
  return {
    kind: 'desktop',
    routing: 'hash',
    getHostInfo: () => (hostInfo ??= bridge.getHostInfo()),
    dispose: () => undefined,
  };
}
