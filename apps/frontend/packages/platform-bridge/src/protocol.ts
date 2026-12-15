/**
 * Message protocol shared by the React application (running in a VS Code webview or an Electron
 * renderer) and the host process that embeds it.
 *
 * Every message crossing a process boundary is an envelope tagged with the protocol name and
 * version, and is validated with the `parse*` functions before it is used. Unknown or malformed
 * messages are rejected (`undefined`), never partially trusted.
 */

import { isRecord } from './guards';

export const PROTOCOL = 'sci2code.host';
export const PROTOCOL_VERSION = 1;

export const PLATFORM_KINDS = ['browser', 'desktop', 'vscode'] as const;
export type PlatformKind = (typeof PLATFORM_KINDS)[number];

/** Information about the host the shared application is running in. */
export interface HostInfo {
  readonly host: PlatformKind;
  /** Host runtime version (VS Code or Electron version); `null` in a plain browser. */
  readonly hostVersion: string | null;
}

export interface Envelope<TType extends string, TPayload> {
  readonly protocol: typeof PROTOCOL;
  readonly version: typeof PROTOCOL_VERSION;
  readonly type: TType;
  readonly payload: TPayload;
}

/** Client (React app) -> host: the application has booted and is listening for messages. */
export type ClientReadyMessage = Envelope<'client.ready', { readonly platform: PlatformKind }>;
export type ClientToHostMessage = ClientReadyMessage;

/** Host -> client: reply to `client.ready` describing the host. */
export type HostHandshakeMessage = Envelope<'host.handshake', HostInfo>;
export type HostToClientMessage = HostHandshakeMessage;

type AnyMessage = ClientToHostMessage | HostToClientMessage;

export function createMessage<TMessage extends AnyMessage>(
  type: TMessage['type'],
  payload: TMessage['payload'],
): TMessage {
  return { protocol: PROTOCOL, version: PROTOCOL_VERSION, type, payload } as TMessage;
}

export function isPlatformKind(value: unknown): value is PlatformKind {
  return typeof value === 'string' && (PLATFORM_KINDS as readonly string[]).includes(value);
}

const MAX_VERSION_LENGTH = 64;

export function isHostInfo(value: unknown): value is HostInfo {
  if (!isRecord(value) || !isPlatformKind(value['host'])) {
    return false;
  }
  const hostVersion = value['hostVersion'];
  return (
    hostVersion === null ||
    (typeof hostVersion === 'string' && hostVersion.length <= MAX_VERSION_LENGTH)
  );
}

function readEnvelope(data: unknown): { type: string; payload: unknown } | undefined {
  if (
    !isRecord(data) ||
    data['protocol'] !== PROTOCOL ||
    data['version'] !== PROTOCOL_VERSION ||
    typeof data['type'] !== 'string'
  ) {
    return undefined;
  }
  return { type: data['type'], payload: data['payload'] };
}

/** Validates a message received by a host from the client application. */
export function parseClientToHostMessage(data: unknown): ClientToHostMessage | undefined {
  const envelope = readEnvelope(data);
  if (envelope?.type === 'client.ready') {
    const { payload } = envelope;
    if (isRecord(payload) && isPlatformKind(payload['platform'])) {
      return createMessage<ClientReadyMessage>('client.ready', { platform: payload['platform'] });
    }
  }
  return undefined;
}

/** Validates a message received by the client application from its host. */
export function parseHostToClientMessage(data: unknown): HostToClientMessage | undefined {
  const envelope = readEnvelope(data);
  if (envelope?.type === 'host.handshake' && isHostInfo(envelope.payload)) {
    const { host, hostVersion } = envelope.payload;
    return createMessage<HostHandshakeMessage>('host.handshake', { host, hostVersion });
  }
  return undefined;
}
