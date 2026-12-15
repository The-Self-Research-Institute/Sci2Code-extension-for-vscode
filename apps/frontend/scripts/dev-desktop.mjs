// Desktop development loop: Vite dev server (HMR) + Electron pointed at it.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

import electronPath from 'electron';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '..');

const electronBuild = spawnSync(process.execPath, ['scripts/build-electron.mjs'], {
  cwd: root,
  stdio: 'inherit',
});
if (electronBuild.status !== 0) {
  process.exit(electronBuild.status ?? 1);
}

const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts') });
await server.listen();
const rendererUrl = server.resolvedUrls?.local[0];
if (!rendererUrl) {
  throw new Error('Vite dev server did not report a local URL');
}

const electron = spawn(String(electronPath), ['.'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, SCI2CODE_RENDERER_URL: rendererUrl },
});
electron.on('exit', (code) => {
  void server.close().then(() => process.exit(code ?? 0));
});
