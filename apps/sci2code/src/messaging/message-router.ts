import {
  createMessage,
  parseClientToHostMessage,
  type ClientReadyMessage,
  type HostHandshakeMessage,
  type HostInfo,
  type HostToClientMessage,
} from '@sci2code/platform-bridge';

export interface MessageRouterOptions {
  readonly hostInfo: HostInfo;
  /** Sends a message to the webview (`webview.postMessage`). */
  readonly post: (message: HostToClientMessage) => unknown;
  readonly onClientReady?: (payload: ClientReadyMessage['payload']) => void;
  readonly onInvalidMessage?: () => void;
}

/**
 * Returns the handler for `webview.onDidReceiveMessage`. Every inbound message is validated
 * against the platform-bridge protocol; anything else is dropped. Independent of the VS Code API
 * so it can be unit tested.
 */
export function createMessageRouter(options: MessageRouterOptions): (data: unknown) => void {
  return (data) => {
    const message = parseClientToHostMessage(data);
    if (!message) {
      options.onInvalidMessage?.();
      return;
    }
    // `client.ready` is currently the only client message; dispatch on `message.type` once the
    // protocol gains more variants (switch-exhaustiveness-check then enforces full coverage).
    options.post(createMessage<HostHandshakeMessage>('host.handshake', options.hostInfo));
    options.onClientReady?.(message.payload);
  };
}
