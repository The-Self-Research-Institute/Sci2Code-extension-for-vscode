import { DESKTOP_BRIDGE_KEY, isDesktopBridge } from '@sci2code/platform-bridge';

import { createBrowserAdapter } from './browser/browser.adapter';
import { createDesktopAdapter } from './desktop/desktop.adapter';
import { createVsCodeAdapter, isAcquireVsCodeApi } from './vscode/vscode.adapter';

import type { PlatformAdapter, PlatformKind } from './platform.interface';
import type { MessageTarget } from './vscode/vscode.adapter';

/** Globals that hosts inject into the page. Each one is untrusted until validated. */
export interface HostScope extends MessageTarget {
  readonly acquireVsCodeApi?: unknown;
  readonly [DESKTOP_BRIDGE_KEY]?: unknown;
}

/** Determines the host from injected globals. A page without host globals is a browser. */
export function detectPlatformKind(scope: Omit<HostScope, keyof MessageTarget>): PlatformKind {
  if (isAcquireVsCodeApi(scope.acquireVsCodeApi)) {
    return 'vscode';
  }
  if (isDesktopBridge(scope[DESKTOP_BRIDGE_KEY])) {
    return 'desktop';
  }
  return 'browser';
}

export function createPlatform(scope: HostScope = window): PlatformAdapter {
  const kind = detectPlatformKind(scope);
  switch (kind) {
    case 'vscode': {
      const acquire = scope.acquireVsCodeApi;
      if (!isAcquireVsCodeApi(acquire)) {
        throw new Error('VS Code webview API is not available');
      }
      return createVsCodeAdapter(scope, acquire);
    }
    case 'desktop': {
      const bridge = scope[DESKTOP_BRIDGE_KEY];
      if (!isDesktopBridge(bridge)) {
        throw new Error('Desktop bridge is not available');
      }
      return createDesktopAdapter(bridge);
    }
    case 'browser':
      return createBrowserAdapter();
  }
}
