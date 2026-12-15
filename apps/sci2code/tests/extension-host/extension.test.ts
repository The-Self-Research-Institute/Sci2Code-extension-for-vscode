import * as assert from 'node:assert/strict';

import * as vscode from 'vscode';

import type { Sci2CodeExtensionApi } from '../../src/api/extension-api';

const EXTENSION_ID = 'SelfResearchInstitute.sci2code';

async function activateExtension(): Promise<Sci2CodeExtensionApi> {
  const extension = vscode.extensions.getExtension<Sci2CodeExtensionApi>(EXTENSION_ID);
  assert.ok(extension, `${EXTENSION_ID} is not installed in the test instance`);
  return extension.activate();
}

describe('Sci2Code extension host', () => {
  it('activates and registers its commands', async () => {
    await activateExtension();
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes('sci2code.showApp'));
  });

  it('loads the shared frontend build in the webview and completes the handshake', async () => {
    const api = await activateExtension();
    const connected = new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        subscription.dispose();
        reject(new Error('The webview did not connect within 30 seconds'));
      }, 30_000);
      const subscription = api.onDidConnectWebview((payload) => {
        clearTimeout(timer);
        subscription.dispose();
        resolve(payload);
      });
    });

    await vscode.commands.executeCommand('sci2code.showApp');

    // `platform: "vscode"` is reported by the React app's platform factory, proving that the
    // shared bundle booted inside the webview and selected the VS Code adapter.
    assert.deepEqual(await connected, { platform: 'vscode' });
  });
});
