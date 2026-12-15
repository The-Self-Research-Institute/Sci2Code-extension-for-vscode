import path from 'node:path';

import { _electron as electron, expect, test } from '@playwright/test';

const frontendRoot = path.resolve(import.meta.dirname, '../../..');

test.describe('Electron desktop host', () => {
  test('loads the shared frontend build through the preload bridge', async () => {
    const app = await electron.launch({ args: [frontendRoot] });
    try {
      const window = await app.firstWindow();

      await expect(window.getByTestId('platform-kind')).toHaveText('desktop');
      await expect(window.getByTestId('host-status')).toHaveText(/^desktop \d+\.\d+\.\d+/);
      // Served from the shared build through the privileged app:// protocol, not file://.
      expect(window.url()).toMatch(/^app:\/\/renderer\/index\.html(#\/)?$/);

      // The renderer must not have Node.js integration.
      const nodeGlobals = await window.evaluate(() => ({
        require: typeof (globalThis as Record<string, unknown>)['require'],
        process: typeof (globalThis as Record<string, unknown>)['process'],
      }));
      expect(nodeGlobals).toEqual({ require: 'undefined', process: 'undefined' });
    } finally {
      await app.close();
    }
  });
});
