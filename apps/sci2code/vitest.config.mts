import { defineConfig } from 'vitest/config';

/** Fast tests for host logic that does not need VS Code (extension-host tests use mocha). */
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/contracts/**/*.test.ts'],
    environment: 'node',
  },
});
