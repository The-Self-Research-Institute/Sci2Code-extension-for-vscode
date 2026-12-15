import path from 'node:path';

import { app, BrowserWindow, shell } from 'electron';

import { registerIpcHandlers } from '../ipc/handlers';

import {
  RENDERER_ORIGIN,
  registerRendererProtocol,
  registerRendererSchemeAsPrivileged,
} from './renderer-protocol';

/** Development only: load the renderer from the Vite dev server (see scripts/dev-desktop.mjs). */
const devRendererUrl = app.isPackaged ? undefined : process.env['SCI2CODE_RENDERER_URL'];
const rendererEntryUrl = devRendererUrl ?? `${RENDERER_ORIGIN}/index.html`;
const trustedOrigin = new URL(rendererEntryUrl).origin;

function isTrustedRendererUrl(url: string): boolean {
  try {
    return new URL(url).origin === trustedOrigin;
  } catch {
    return false;
  }
}

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  window.once('ready-to-show', () => {
    window.show();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererUrl(url)) {
      event.preventDefault();
    }
  });

  void window.loadURL(rendererEntryUrl);
  return window;
}

registerRendererSchemeAsPrivileged();

void app.whenReady().then(() => {
  // The renderer is the shared Vite build output of apps/frontend.
  registerRendererProtocol(path.join(app.getAppPath(), 'dist'));
  registerIpcHandlers(isTrustedRendererUrl);
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
