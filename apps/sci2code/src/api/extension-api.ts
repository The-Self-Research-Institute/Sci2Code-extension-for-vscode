import type { ClientReadyMessage } from '@sci2code/platform-bridge';

import type { WebviewProvider } from '../webview/webview-provider';
import type * as vscode from 'vscode';

/** Public API returned from `activate()` (used by extension-host tests and other extensions). */
export interface Sci2CodeExtensionApi {
  readonly onDidConnectWebview: vscode.Event<ClientReadyMessage['payload']>;
}

export function createExtensionApi(webview: WebviewProvider): Sci2CodeExtensionApi {
  return { onDidConnectWebview: webview.onDidConnect };
}
