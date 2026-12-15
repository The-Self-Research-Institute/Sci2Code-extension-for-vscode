import { describe, expect, it, vi } from 'vitest';

import { PROTOCOL, PROTOCOL_VERSION } from '@sci2code/platform-bridge';

import { createMessageRouter } from '../../src/messaging/message-router';

const hostInfo = { host: 'vscode', hostVersion: '1.150.0' } as const;

function setup() {
  const post = vi.fn();
  const onClientReady = vi.fn();
  const onInvalidMessage = vi.fn();
  const route = createMessageRouter({ hostInfo, post, onClientReady, onInvalidMessage });
  return { route, post, onClientReady, onInvalidMessage };
}

describe('createMessageRouter', () => {
  it('answers client.ready with a host handshake', () => {
    const { route, post, onClientReady } = setup();
    route({
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'client.ready',
      payload: { platform: 'vscode' },
    });
    expect(post).toHaveBeenCalledWith({
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      type: 'host.handshake',
      payload: hostInfo,
    });
    expect(onClientReady).toHaveBeenCalledWith({ platform: 'vscode' });
  });

  it.each([
    undefined,
    'client.ready',
    { type: 'client.ready', payload: { platform: 'vscode' } },
    { protocol: PROTOCOL, version: 999, type: 'client.ready', payload: { platform: 'vscode' } },
    { protocol: PROTOCOL, version: PROTOCOL_VERSION, type: 'run.command', payload: {} },
  ])('drops invalid message %j', (data) => {
    const { route, post, onInvalidMessage } = setup();
    route(data);
    expect(post).not.toHaveBeenCalled();
    expect(onInvalidMessage).toHaveBeenCalledOnce();
  });
});
