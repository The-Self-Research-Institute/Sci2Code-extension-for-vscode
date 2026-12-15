import { expect, test } from '@playwright/test';

test.describe('browser deployment of the shared frontend build', () => {
  test('boots with the browser platform adapter and no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text());
      }
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Sci2Code' })).toBeVisible();
    await expect(page.getByTestId('platform-kind')).toHaveText('browser');
    await expect(page.getByTestId('host-status')).toHaveText('browser');
    expect(errors).toEqual([]);
  });

  test('uses history routing with an SPA fallback', async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });
});
