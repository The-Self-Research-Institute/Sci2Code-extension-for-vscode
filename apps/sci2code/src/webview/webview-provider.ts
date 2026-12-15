import * as vscode from 'vscode';

import type { ClientReadyMessage } from '@sci2code/platform-bridge';

import { createMessageRouter } from '../messaging/message-router';
import { createNonce } from '../utils/nonce';

import { renderWebviewHtml } from './webview-html';

/**
 * Hosts the shared frontend build (copied to media/webview by esbuild.config.mjs) in a webview
 * panel and wires validated messaging between the webview and the extension host.
 */
export class WebviewProvider implements vscode.Disposable {
  static readonly viewType = 'sci2code.app';

  private panel: vscode.WebviewPanel | undefined;
  private readonly connectedEmitter = new vscode.EventEmitter<ClientReadyMessage['payload']>();
  /** Fires when the React app in the webview has booted and completed the handshake. */
  readonly onDidConnect = this.connectedEmitter.event;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly log: vscode.LogOutputChannel,
  ) {}

  private get assetsRoot(): vscode.Uri {
    return vscode.Uri.joinPath(this.extensionUri, 'media', 'webview');
  }

  async show(): Promise<void> {
    if (this.panel) {
      this.panel.reveal();
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      WebviewProvider.viewType,
      'Sci2Code',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        // The webview may only load files from the copied frontend build.
        localResourceRoots: [this.assetsRoot],
      },
    );
    this.panel = panel;

    const route = createMessageRouter({
      hostInfo: { host: 'vscode', hostVersion: vscode.version },
      post: (message) => panel.webview.postMessage(message),
      onClientReady: (payload) => {
        this.log.info(`Webview connected (platform: ${payload.platform})`);
        this.connectedEmitter.fire(payload);
      },
      onInvalidMessage: () => {
        this.log.warn('Ignored an invalid message from the webview');
      },
    });
    const subscriptions = [panel.webview.onDidReceiveMessage(route)];
    panel.onDidDispose(() => {
      this.panel = undefined;
      vscode.Disposable.from(...subscriptions).dispose();
    });

    try {
      panel.webview.html = await this.renderHtml(panel.webview);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.log.error(`Failed to load webview assets: ${reason}`);
      void vscode.window.showErrorMessage(
        'Sci2Code: the webview assets are missing. Rebuild the extension with "pnpm build".',
      );
      panel.dispose();
    }
  }

  private async renderHtml(webview: vscode.Webview): Promise<string> {
    const indexHtml = await vscode.workspace.fs.readFile(
      vscode.Uri.joinPath(this.assetsRoot, 'index.html'),
    );
    return renderWebviewHtml({
      html: new TextDecoder().decode(indexHtml),
      baseUri: webview.asWebviewUri(this.assetsRoot).toString(),
      cspSource: webview.cspSource,
      nonce: createNonce(),
    });
  }

  dispose(): void {
    this.panel?.dispose();
    this.connectedEmitter.dispose();
  }
}
