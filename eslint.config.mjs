// @ts-check
/**
 * Shared ESLint configuration for the whole monorepo.
 *
 * Every workspace package runs `eslint .` from its own directory; ESLint resolves this file by
 * walking up the directory tree, so all packages share one set of rules and boundaries.
 *
 * Architectural boundaries are enforced with `no-restricted-imports` per area (see BOUNDARIES).
 * ESLint does not merge options of the same rule across config objects, so every area below
 * declares its complete restriction list exactly once.
 */
import js from '@eslint/js';
import eslintReact from '@eslint-react/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const root = import.meta.dirname;

/** Packages export a public API only; reaching into another package's sources is forbidden. */
const noDeepImports = {
  group: ['@sci2code/*/src', '@sci2code/*/src/**', '@sci2code/*/dist/**'],
  message: 'Import workspace packages through their public entry point (package.json "exports").',
};

const nodeBuiltins = {
  group: ['node:*'],
  message: 'Node.js built-ins are not available in renderer/webview code.',
};

const BOUNDARIES = {
  /** Shared React application: no host APIs, no backend code, no direct adapter access. */
  frontendApp: {
    paths: [
      { name: 'electron', message: 'Use the PlatformAdapter from src/platform instead.' },
      { name: 'vscode', message: 'Use the PlatformAdapter from src/platform instead.' },
      { name: '@sci2code/backend', message: 'The frontend must not import backend code.' },
      { name: '@sci2code/database', message: 'The frontend must not import backend code.' },
    ],
    patterns: [
      noDeepImports,
      nodeBuiltins,
      { group: ['@nestjs/*', '@prisma/*'], message: 'The frontend must not import backend code.' },
      {
        group: ['**/electron/**'],
        message: 'Electron main/preload code is isolated from the renderer.',
      },
    ],
  },
  /** Only src/platform may import concrete adapters; everything else uses the factory/interface. */
  frontendAdapterInternals: {
    group: ['**/platform/browser/**', '**/platform/desktop/**', '**/platform/vscode/**'],
    message: 'Depend on PlatformAdapter (src/platform/platform.interface) and usePlatform().',
  },
  /** Electron main and preload processes. */
  electron: {
    paths: [
      { name: 'react', message: 'Electron main/preload must not import renderer code.' },
      { name: 'react-dom', message: 'Electron main/preload must not import renderer code.' },
      { name: 'vscode', message: 'Electron code must not depend on the VS Code API.' },
    ],
    patterns: [
      noDeepImports,
      {
        group: ['**/src/**', '../../src/**'],
        message: 'Renderer code lives in apps/frontend/src.',
      },
      {
        group: ['@nestjs/*', '@prisma/*', '@sci2code/backend', '@sci2code/database'],
        message: 'No backend code in Electron.',
      },
    ],
  },
  /** Host protocol package: pure TypeScript usable in every runtime. */
  platformBridge: {
    paths: [
      { name: 'react', message: 'platform-bridge must stay framework-agnostic.' },
      { name: 'electron', message: 'platform-bridge must not depend on host APIs.' },
      { name: 'vscode', message: 'platform-bridge must not depend on host APIs.' },
    ],
    patterns: [noDeepImports, nodeBuiltins],
  },
  /** NestJS backend and its packages. */
  backend: {
    paths: [
      { name: 'react', message: 'The backend must not import frontend code.' },
      { name: 'react-dom', message: 'The backend must not import frontend code.' },
      { name: 'electron', message: 'The backend must not import client host code.' },
      { name: 'vscode', message: 'The backend must not import client host code.' },
      { name: '@sci2code/frontend', message: 'The backend must not import frontend code.' },
      { name: '@sci2code/platform-bridge', message: 'The backend must not import frontend code.' },
    ],
    patterns: [
      noDeepImports,
      {
        group: ['**/frontend/**', '**/sci2code/src/**'],
        message: 'The backend must not import client code.',
      },
    ],
  },
  /** VS Code extension host. */
  extension: {
    paths: [
      { name: 'electron', message: 'The extension host must not import Electron code.' },
      {
        name: 'react',
        message:
          'There is no React in the extension host; the webview loads the shared frontend build.',
      },
      {
        name: 'react-dom',
        message:
          'There is no React in the extension host; the webview loads the shared frontend build.',
      },
      {
        name: '@sci2code/frontend',
        message: 'Consume the frontend build output, not its sources.',
      },
    ],
    patterns: [
      noDeepImports,
      {
        group: ['**/frontend/src/**', '**/frontend/electron/**'],
        message: 'Consume the frontend build output, not its sources.',
      },
      {
        group: ['@nestjs/*', '@prisma/*', '@sci2code/backend', '@sci2code/database'],
        message: 'The extension talks to the backend over HTTP, not by importing it.',
      },
    ],
  },
};

/** @param {{ paths?: object[], patterns?: object[] }} spec */
const restrict = (spec) => ['error', { paths: spec.paths ?? [], patterns: spec.patterns ?? [] }];

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/dist-electron/',
    '**/out/',
    '**/coverage/',
    '**/test-results/',
    '**/playwright-report/',
    '**/src/generated/',
    '**/.vscode-test/',
    '**/.turbo/',
    'apps/sci2code/media/',
    'docs/',
  ]),

  // ---- Baseline for every JS/TS file -------------------------------------------------------
  js.configs.recommended,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({
          alwaysTryTypes: true,
          noWarnOnMultipleProjects: true,
          project: [`${root}/apps/*/tsconfig.json`, `${root}/apps/*/packages/*/tsconfig.json`],
        }),
      ],
    },
    rules: {
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-throw-literal': 'error',
      'prefer-const': 'error',
      'import-x/no-cycle': ['error', { ignoreExternal: true }],
      'import-x/no-self-import': 'error',
      // Flags the documented default-import usage of plugins such as typescript-eslint.
      'import-x/no-named-as-default': 'off',
      'import-x/no-named-as-default-member': 'off',
      'import-x/no-useless-path-segments': 'error',
      'import-x/no-duplicates': 'error',
      'import-x/first': 'error',
      'import-x/newline-after-import': 'error',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'type'],
          pathGroups: [{ pattern: '@sci2code/**', group: 'internal' }],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },

  // ---- TypeScript (type-aware) ---------------------------------------------------------------
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: root },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
      ],
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      // TypeScript already reports unresolved imports and named exports.
      'import-x/named': 'off',
      'import-x/namespace': 'off',
      'import-x/default': 'off',
      'import-x/no-named-as-default-member': 'off',
      'import-x/no-unresolved': 'off',
    },
  },

  // ---- Plain JS config/scripts: no type information ------------------------------------------
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },

  // ---- Frontend (shared React application) ---------------------------------------------------
  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    extends: [eslintReact.configs['recommended-type-checked'], reactHooks.configs.flat.recommended],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['apps/frontend/src/**/*.{ts,tsx}'],
    ignores: ['apps/frontend/src/platform/**'],
    rules: {
      'no-restricted-imports': restrict({
        paths: BOUNDARIES.frontendApp.paths,
        patterns: [...BOUNDARIES.frontendApp.patterns, BOUNDARIES.frontendAdapterInternals],
      }),
    },
  },
  {
    files: ['apps/frontend/src/platform/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': restrict(BOUNDARIES.frontendApp) },
  },
  {
    files: ['apps/frontend/electron/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-restricted-imports': restrict(BOUNDARIES.electron) },
  },
  {
    files: ['apps/frontend/packages/platform-bridge/**/*.ts'],
    rules: { 'no-restricted-imports': restrict(BOUNDARIES.platformBridge) },
  },

  // ---- Backend (NestJS) ----------------------------------------------------------------------
  {
    files: ['apps/backend/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node },
      // Lets consistent-type-imports keep value imports that decorator metadata needs for DI.
      parserOptions: { emitDecoratorMetadata: true, experimentalDecorators: true },
    },
    rules: {
      'no-restricted-imports': restrict(BOUNDARIES.backend),
      // NestJS documents plain object literals for its option classes (e.g. NestApplicationOptions).
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },

  // ---- Sci2Code VS Code extension host -------------------------------------------------------
  {
    files: ['apps/sci2code/**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-restricted-imports': restrict(BOUNDARIES.extension) },
  },

  // ---- Tests ---------------------------------------------------------------------------------
  {
    files: ['**/tests/**/*.{ts,tsx}', '**/*.{test,spec}.{ts,tsx}'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },

  // Must stay last: turns off stylistic rules that conflict with Prettier.
  prettier,
);
