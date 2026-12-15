import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { protocol } from 'electron';

/**
 * The renderer is served from the shared Vite build (`apps/frontend/dist`) through a privileged
 * custom scheme instead of `file://`. This gives the renderer a stable origin, lets the main
 * process attach a Content Security Policy header, and confines reads to the build directory.
 */
export const RENDERER_SCHEME = 'app';
export const RENDERER_HOST = 'renderer';
export const RENDERER_ORIGIN = `${RENDERER_SCHEME}://${RENDERER_HOST}`;

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

/** Must run before `app.whenReady()`. */
export function registerRendererSchemeAsPrivileged(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: RENDERER_SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true },
    },
  ]);
}

export function resolveRendererFile(rootDir: string, requestUrl: string): string | undefined {
  const url = new URL(requestUrl);
  if (url.protocol !== `${RENDERER_SCHEME}:` || url.host !== RENDERER_HOST) {
    return undefined;
  }
  const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const root = path.resolve(rootDir);
  const filePath = path.resolve(root, relative);
  return filePath.startsWith(root + path.sep) ? filePath : undefined;
}

export function registerRendererProtocol(rootDir: string): void {
  protocol.handle(RENDERER_SCHEME, async (request) => {
    const filePath = resolveRendererFile(rootDir, request.url);
    if (!filePath) {
      return new Response('Forbidden', { status: 403 });
    }
    try {
      const body = await readFile(filePath);
      return new Response(body, {
        headers: {
          'content-type':
            CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
          'content-security-policy': CONTENT_SECURITY_POLICY,
          'x-content-type-options': 'nosniff',
        },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}
