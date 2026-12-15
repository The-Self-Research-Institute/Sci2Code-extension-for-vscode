import { defineConfig } from '@vscode/test-cli';

// Runs tests/extension-host inside a real VS Code instance (downloaded into .vscode-test/).
export default defineConfig({
  files: 'out/tests/extension-host/**/*.test.js',
  version: 'stable',
  launchArgs: ['--disable-extensions', '--disable-workspace-trust'],
  mocha: { ui: 'bdd', timeout: 60_000 },
});
