import type { HostInfo, PlatformAdapter } from '../platform.interface';

export function createBrowserAdapter(): PlatformAdapter {
  const hostInfo = Promise.resolve<HostInfo>({ host: 'browser', hostVersion: null });
  return {
    kind: 'browser',
    routing: 'history',
    getHostInfo: () => hostInfo,
    dispose: () => undefined,
  };
}
