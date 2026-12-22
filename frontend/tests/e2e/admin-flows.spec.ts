import { test, expect } from '@playwright/test';

test.describe('Admin Flows & Route Guards', () => {
  test('unauthenticated /admin/payments redirects to /login cleanly without crash', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/admin/payments');
    await page.waitForURL(/\/login(\?.*)?$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('unauthenticated /admin/settings redirects to /login cleanly without crash', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/admin/settings');
    await page.waitForURL(/\/login(\?.*)?$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
