import { test, expect, type Page } from '@playwright/test';

const MOJIBAKE_REGEX = /â€|â‚¹|Ã‚|ðŸ|\uFFFD/;

function trackRuntimeErrors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

test.describe('Security & Auth Route Guards', () => {
  test('unauthenticated access to /dashboard redirects to /login', async ({ page }) => {
    const { pageErrors } = trackRuntimeErrors(page);
    await page.goto('/dashboard');
    await page.waitForURL(/\/login(\?.*)?$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('unauthenticated access to /customer redirects to /login', async ({ page }) => {
    const { pageErrors } = trackRuntimeErrors(page);
    await page.goto('/customer');
    await page.waitForURL(/\/login(\?.*)?$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('unauthenticated access to /admin/dashboard redirects to /login', async ({ page }) => {
    const { pageErrors } = trackRuntimeErrors(page);
    await page.goto('/admin/dashboard');
    await page.waitForURL(/\/login(\?.*)?$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('login page renders cleanly with zero console/page errors and zero Mojibake', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Sign in/i })).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(MOJIBAKE_REGEX);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
