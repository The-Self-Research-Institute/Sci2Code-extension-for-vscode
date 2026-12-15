import { describe, expect, it, vi } from 'vitest';

import {
  DESKTOP_BRIDGE_KEY,
  PROTOCOL,
  PROTOCOL_VERSION,
  type DesktopBridge,
} from '@sci2code/platform-bridge';

import {
  createPlatform,
  detectPlatformKind,
  type HostScope,
} from '../../src/platform/platform.factory';

/** A window stand-in: a real EventTarget carrying the given host globals. */
function hostScope(target: EventTarget, globals: Record<string, unknown> = {}): HostScope {
  return Object.assign(target, globals) as unknown as HostScope;
}

const desktopBridge: DesktopBridge = {
  getHostInfo: () => Promise.resolve({ host: 'desktop', hostVersion: '45.0.0' }),
};

describe('detectPlatformKind', () => {
  it('defaults to the browser when no host globals are present', () => {
    expect(detectPlatformKind({})).toBe('browser');
  });

  it('detects the VS Code webview from acquireVsCodeApi', () => {
    expect(detectPlatformKind({ acquireVsCodeApi: () => ({ postMessage: vi.fn() }) })).toBe(
      'vscode',
    );
  });

  it('detects Electron from a valid preload bridge', () => {
    expect(detectPlatformKind({ [DESKTOP_BRIDGE_KEY]: desktopBridge })).toBe('desktop');
  });

  it('ignores a malformed desktop bridge', () => {
    expect(detectPlatformKind({ [DESKTOP_BRIDGE_KEY]: { getHostInfo: 'nope' } })).toBe('browser');
  });
});

describe('createPlatform', () => {
  it('uses history routing in the browser and hash routing in embedded hosts', () => {
    expect(createPlatform(hostScope(new EventTarget())).routing).toBe('history');
    expect(
      createPlatform(hostScope(new EventTarget(), { [DESKTOP_BRIDGE_KEY]: desktopBridge })).routing,
    ).toBe('hash');
  });

  it('performs the validated VS Code handshake', async () => {
    const target = new EventTarget();
    const postMessage = vi.fn();
    const platform = createPlatform(
      hostScope(target, { acquireVsCodeApi: () => ({ postMessage }) }),
    );

    expect(platform.kind).toBe('vscode');
    expect(postMessage).toHaveBeenCalledWith({
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'client.ready',
      payload: { platform: 'vscode' },
    });

    // Malformed messages are ignored; only a valid handshake resolves host info.
    target.dispatchEvent(new MessageEvent('message', { data: { type: 'host.handshake' } }));
    target.dispatchEvent(
      new MessageEvent('message', {
        data: {
          protocol: PROTOCOL,
          version: PROTOCOL_VERSION,
          type: 'host.handshake',
          payload: { host: 'vscode', hostVersion: '1.150.0' },
        },
      }),
    );

    await expect(platform.getHostInfo()).resolves.toEqual({
      host: 'vscode',
      hostVersion: '1.150.0',
    });
    platform.dispose();
  });
});
