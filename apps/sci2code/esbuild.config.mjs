// Build for the Sci2Code extension host.
//
//   node esbuild.config.mjs --production   bundle src/extension.ts + copy webview assets
//   node esbuild.config.mjs --watch        same, rebuilding on change
//   node esbuild.config.mjs --tests        bundle tests/extension-host for @vscode/test-cli
//
// The webview UI is NOT compiled here. The extension consumes the single Vite build of
// apps/frontend (resolved through the @sci2code/frontend workspace dependency) and copies it
// verbatim into media/webview/.
import { cpSync, existsSync, globSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { build, context } from 'esbuild';

const root = import.meta.dirname;
const args = new Set(process.argv.slice(2));
const production = args.has('--production');

/** @type {import('esbuild').BuildOptions} */
const common = {
  absWorkingDir: root,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  // VS Code 1.95 (the minimum engine) runs extensions on Node.js 20.
  target: 'node20',
  external: ['vscode'],
  logLevel: 'info',
};

function copyWebviewAssets() {
  const require = createRequire(import.meta.url);
  const frontendRoot = path.dirname(require.resolve('@sci2code/frontend/package.json'));
  const source = path.join(frontendRoot, 'dist');
  const target = path.join(root, 'media', 'webview');
  if (!existsSync(path.join(source, 'index.html'))) {
    throw new Error(
      `Frontend build not found at ${source}. Run "pnpm --filter @sci2code/frontend build:web" first.`,
    );
  }
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
  console.log(`Copied frontend build ${path.relative(root, source)} -> media/webview`);
}

if (args.has('--tests')) {
  await build({
    ...common,
    entryPoints: globSync('tests/extension-host/**/*.test.ts', { cwd: root }),
    outdir: 'out/tests/extension-host',
    external: ['vscode', 'mocha'],
    sourcemap: true,
  });
} else {
  copyWebviewAssets();
  const options = {
    ...common,
    entryPoints: ['src/extension.ts'],
    outfile: 'dist/extension.js',
    minify: production,
    sourcemap: !production,
  };
  if (args.has('--watch')) {
    const ctx = await context(options);
    await ctx.watch();
  } else {
    await build(options);
  }
}
