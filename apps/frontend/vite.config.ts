import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * The single frontend build. Its output (`dist/`) is consumed unchanged by:
 *  - the browser deployment (nginx, deploy/nginx),
 *  - the Electron renderer (served through the `app://` protocol, electron/main),
 *  - the Sci2Code VS Code webview (copied into apps/sci2code/media/webview).
 *
 * `base: './'` emits relative asset URLs so the same files work under any origin or path:
 * an nginx root, `app://renderer/`, or a VS Code webview resource URI (the extension host
 * injects a matching `<base href>`).
 */
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    modulePreload: { polyfill: false },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
