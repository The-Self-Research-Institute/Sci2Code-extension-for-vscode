import { describe, expect, it } from 'vitest';

import {
  createMessage,
  parseClientToHostMessage,
  parseHostToClientMessage,
  PROTOCOL,
  PROTOCOL_VERSION,
  type ClientReadyMessage,
  type HostHandshakeMessage,
} from '@sci2code/platform-bridge';

/**
 * Contract between the shared frontend (webview side) and this extension host. Both sides use
 * @sci2code/platform-bridge; these tests pin the wire format so a change is a conscious decision.
 */
describe('webview <-> extension host protocol', () => {
  it('has a stable envelope', () => {
    expect(createMessage<ClientReadyMessage>('client.ready', { platform: 'vscode' })).toEqual({
      protocol: 'sci2code.host',
      version: 1,
      type: 'client.ready',
      payload: { platform: 'vscode' },
    });
  });

  it('round-trips messages created by either side', () => {
    const ready = createMessage<ClientReadyMessage>('client.ready', { platform: 'vscode' });
    const handshake = createMessage<HostHandshakeMessage>('host.handshake', {
      host: 'vscode',
      hostVersion: '1.150.0',
    });
    expect(parseClientToHostMessage(ready)).toEqual(ready);
    expect(parseHostToClientMessage(handshake)).toEqual(handshake);
  });

  it('strips unknown payload fields instead of forwarding them', () => {
    const parsed = parseClientToHostMessage({
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'client.ready',
      payload: { platform: 'vscode', injected: '<script>' },
    });
    expect(parsed?.payload).toEqual({ platform: 'vscode' });
  });

  it('does not accept host messages as client messages and vice versa', () => {
    const handshake = createMessage<HostHandshakeMessage>('host.handshake', {
      host: 'vscode',
      hostVersion: null,
    });
    expect(parseClientToHostMessage(handshake)).toBeUndefined();
    expect(
      parseHostToClientMessage(
        createMessage<ClientReadyMessage>('client.ready', { platform: 'vscode' }),
      ),
    ).toBeUndefined();
  });

  it('rejects unknown platforms and oversized versions', () => {
    expect(
      parseClientToHostMessage({
        ...createMessage<ClientReadyMessage>('client.ready', { platform: 'vscode' }),
        payload: { platform: 'other' },
      }),
    ).toBeUndefined();
    expect(
      parseHostToClientMessage(
        createMessage<HostHandshakeMessage>('host.handshake', {
          host: 'vscode',
          hostVersion: 'x'.repeat(65),
        }),
      ),
    ).toBeUndefined();
  });
});
