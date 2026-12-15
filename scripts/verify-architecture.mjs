#!/usr/bin/env node
// Verifies repository-level architecture invariants that linters and compilers cannot see.
//
//   node scripts/verify-architecture.mjs                  structural checks
//   node scripts/verify-architecture.mjs --require-build  also require built artefacts and prove
//                                                         the webview ships the frontend build
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const requireBuild = process.argv.includes('--require-build');
const failures = [];
const notes = [];

const fail = (message) => failures.push(message);
const at = (...segments) => path.join(root, ...segments);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

// 1. Exactly three applications.
const EXPECTED_APPS = ['backend', 'frontend', 'sci2code'];
const apps = readdirSync(at('apps'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
if (JSON.stringify(apps) !== JSON.stringify(EXPECTED_APPS)) {
  fail(`apps/ must contain exactly ${EXPECTED_APPS.join(', ')}; found: ${apps.join(', ')}`);
}
for (const app of EXPECTED_APPS) {
  if (!existsSync(at('apps', app, 'package.json'))) {
    fail(`apps/${app} has no package.json`);
  }
}

// 2. One project root: no nested repositories, workspaces or lockfiles.
const NESTED_ROOT_MARKERS = [
  '.git',
  'pnpm-workspace.yaml',
  'pnpm-lock.yaml',
  'package-lock.json',
  'yarn.lock',
];
function scanForNestedRoots(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.vscode-test') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (NESTED_ROOT_MARKERS.includes(entry.name)) {
      fail(`Nested project root marker: ${path.relative(root, full)}`);
    } else if (entry.isDirectory()) {
      scanForNestedRoots(full);
    }
  }
}
scanForNestedRoots(at('apps'));
if (existsSync(at('sci2code-platform'))) {
  fail('Unexpected nested project directory sci2code-platform/');
}

// 3. The previous implementation must not come back.
for (const legacy of [
  'src',
  'resources',
  'webpack.config.js',
  '.eslintrc.json',
  'package-lock.json',
]) {
  if (existsSync(at(legacy))) {
    fail(`Legacy implementation path is present at the repository root: ${legacy}`);
  }
}

// 4. Legal and governance files are retained.
for (const file of [
  'LICENSE.md',
  'THIRD_PARTY_NOTICES.md',
  'CODE_OF_CONDUCT.md',
  'GOVERNANCE.md',
  'SECURITY.md',
  'citation.cff',
]) {
  if (!existsSync(at(file))) {
    fail(`Required legal/governance file is missing: ${file}`);
  }
}

// 5. The extension has no frontend toolchain of its own (single React/Vite build).
const extensionManifest = readJson(at('apps', 'sci2code', 'package.json'));
const extensionDeps = {
  ...extensionManifest.dependencies,
  ...extensionManifest.devDependencies,
};
for (const forbidden of ['react', 'react-dom', 'vite', '@vitejs/plugin-react', 'electron']) {
  if (forbidden in extensionDeps) {
    fail(`apps/sci2code must not depend on ${forbidden}; it consumes the frontend build output`);
  }
}
for (const file of readdirSync(at('apps', 'sci2code'))) {
  if (/^vite\.config\./.test(file) || file === 'index.html') {
    fail(`apps/sci2code/${file} suggests a second frontend build`);
  }
}

// 6. The webview ships exactly the frontend build.
function hashTree(dir) {
  const hashes = new Map();
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        const relative = path.relative(dir, full).split(path.sep).join('/');
        hashes.set(relative, createHash('sha256').update(readFileSync(full)).digest('hex'));
      }
    }
  };
  walk(dir);
  return hashes;
}
const frontendDist = at('apps', 'frontend', 'dist');
const webviewAssets = at('apps', 'sci2code', 'media', 'webview');
const built = existsSync(frontendDist) && existsSync(webviewAssets);
if (built) {
  const expected = hashTree(frontendDist);
  const actual = hashTree(webviewAssets);
  const mismatched = [...new Set([...expected.keys(), ...actual.keys()])].filter(
    (file) => expected.get(file) !== actual.get(file),
  );
  if (mismatched.length > 0) {
    fail(
      `Webview assets differ from apps/frontend/dist: ${mismatched.join(', ')} (rebuild sci2code)`,
    );
  } else {
    notes.push(`webview assets are byte-identical to apps/frontend/dist (${expected.size} files)`);
  }
  const indexHtml = readFileSync(path.join(frontendDist, 'index.html'), 'utf8');
  if (/(src|href)="\/assets\//.test(indexHtml)) {
    fail(
      'apps/frontend/dist/index.html uses absolute /assets/ URLs; the shared build needs base "./"',
    );
  }
} else if (requireBuild) {
  fail('Built artefacts missing (apps/frontend/dist, apps/sci2code/media/webview); run pnpm build');
} else {
  notes.push('build artefacts not present: webview asset check skipped (use --require-build)');
}

// 7. Every workspace package is private (nothing is published to npm by accident).
for (const manifest of [
  'apps/frontend/package.json',
  'apps/backend/package.json',
  'apps/sci2code/package.json',
  ...['apps/frontend/packages', 'apps/backend/packages'].flatMap((dir) =>
    readdirSync(at(dir))
      .filter((name) => statSync(at(dir, name)).isDirectory())
      .map((name) => `${dir}/${name}/package.json`),
  ),
]) {
  if (readJson(at(manifest)).private !== true) {
    fail(`${manifest} must set "private": true`);
  }
}

for (const note of notes) {
  console.log(`  - ${note}`);
}
if (failures.length > 0) {
  console.error(`Architecture verification failed:\n${failures.map((f) => `  x ${f}`).join('\n')}`);
  process.exit(1);
}
console.log('Architecture verification passed.');
