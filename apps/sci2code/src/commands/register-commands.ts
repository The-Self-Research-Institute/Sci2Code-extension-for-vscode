import * as vscode from 'vscode';

import type { WebviewProvider } from '../webview/webview-provider';

export const COMMANDS = {
  showApp: 'sci2code.showApp',
} as const;

export function registerCommands(webview: WebviewProvider): vscode.Disposable[] {
  return [vscode.commands.registerCommand(COMMANDS.showApp, () => webview.show())];
}
