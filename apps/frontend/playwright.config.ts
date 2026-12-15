import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env['CI']);
const previewPort = 4173;

/**
 * Application-level end-to-end tests. Both projects run against the production build
 * (`pnpm build`), never against the dev server, so they exercise the real shared assets.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'browser',
      testDir: './tests/e2e/browser',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${previewPort}` },
    },
    {
      name: 'desktop',
      testDir: './tests/e2e/desktop',
    },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${previewPort} --strictPort`,
    url: `http://localhost:${previewPort}`,
    reuseExistingServer: !isCI,
  },
});
