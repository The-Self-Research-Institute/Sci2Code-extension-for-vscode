export {
  PLATFORM_KINDS,
  PROTOCOL,
  PROTOCOL_VERSION,
  createMessage,
  isHostInfo,
  isPlatformKind,
  parseClientToHostMessage,
  parseHostToClientMessage,
} from './protocol';
export type {
  ClientReadyMessage,
  ClientToHostMessage,
  Envelope,
  HostHandshakeMessage,
  HostInfo,
  HostToClientMessage,
  PlatformKind,
} from './protocol';
export { DESKTOP_BRIDGE_KEY, DESKTOP_IPC_CHANNELS, isDesktopBridge } from './desktop';
export type { DesktopBridge } from './desktop';
