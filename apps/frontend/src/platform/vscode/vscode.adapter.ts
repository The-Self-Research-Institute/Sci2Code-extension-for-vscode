import {
  createMessage,
  parseHostToClientMessage,
  type ClientReadyMessage,
} from '@sci2code/platform-bridge';

import type { HostInfo, PlatformAdapter } from '../platform.interface';

/** Subset of the API returned by `acquireVsCodeApi()` inside a VS Code webview. */
export interface VsCodeApi {
  postMessage(message: unknown): void;
}
export type AcquireVsCodeApi = () => VsCodeApi;

/** Minimal surface of `window` needed to receive host messages (an EventTarget in tests). */
export interface MessageTarget {
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
  removeEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
}

const HANDSHAKE_TIMEOUT_MS = 10_000;

export function isAcquireVsCodeApi(value: unknown): value is AcquireVsCodeApi {
  return typeof value === 'function';
}

/**
 * VS Code webview adapter. On creation it announces `client.ready` to the extension host and
 * waits for a validated `host.handshake` reply. `acquireVsCodeApi()` may only be called once per
 * webview, so this adapter must be created exactly once (see main.tsx).
 */
export function createVsCodeAdapter(
  target: MessageTarget,
  acquireVsCodeApi: AcquireVsCodeApi,
): PlatformAdapter {
  const vscode = acquireVsCodeApi();
  let onMessage: ((event: MessageEvent) => void) | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  const hostInfo = new Promise<HostInfo>((resolve, reject) => {
    onMessage = (event: MessageEvent) => {
      const message = parseHostToClientMessage(event.data);
      if (message?.type === 'host.handshake') {
        clearTimeout(timeout);
        resolve(message.payload);
      }
    };
    timeout = setTimeout(() => {
      reject(new Error('Timed out waiting for the VS Code host handshake'));
    }, HANDSHAKE_TIMEOUT_MS);
  });
  // Avoid unhandled rejections when nobody asks for host info before the timeout.
  hostInfo.catch(() => undefined);

  if (onMessage) {
    target.addEventListener('message', onMessage);
  }
  vscode.postMessage(createMessage<ClientReadyMessage>('client.ready', { platform: 'vscode' }));

  return {
    kind: 'vscode',
    routing: 'hash',
    getHostInfo: () => hostInfo,
    dispose: () => {
      clearTimeout(timeout);
      if (onMessage) {
        target.removeEventListener('message', onMessage);
      }
    },
  };
}
