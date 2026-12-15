import * as vscode from 'vscode';

import { createExtensionApi, type Sci2CodeExtensionApi } from './api/extension-api';
import { registerCommands } from './commands/register-commands';
import { WebviewProvider } from './webview/webview-provider';

export function activate(context: vscode.ExtensionContext): Sci2CodeExtensionApi {
  const log = vscode.window.createOutputChannel('Sci2Code', { log: true });
  const webview = new WebviewProvider(context.extensionUri, log);
  context.subscriptions.push(log, webview, ...registerCommands(webview));
  return createExtensionApi(webview);
}

export function deactivate(): void {
  // Disposables registered on the extension context are released by VS Code.
}
