import type { HostInfo, PlatformAdapter } from '../../src/platform/platform.interface';

/** In-memory PlatformAdapter for component tests; no host APIs involved. */
export function createFakePlatform(overrides: Partial<PlatformAdapter> = {}): PlatformAdapter {
  const kind = overrides.kind ?? 'browser';
  const hostInfo: HostInfo = { host: kind, hostVersion: kind === 'browser' ? null : '1.0.0-test' };
  return {
    kind,
    routing: 'hash',
    getHostInfo: () => Promise.resolve(hostInfo),
    dispose: () => undefined,
    ...overrides,
  };
}
