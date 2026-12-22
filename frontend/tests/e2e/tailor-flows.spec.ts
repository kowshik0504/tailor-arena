import { test, expect, type Page } from '@playwright/test';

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

test.describe('Tailor Flows', () => {
  test('/signup renders tailor signup form cleanly with zero errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);
    await page.goto('/signup');

    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await expect(page.getByPlaceholder('Aarav Kapoor')).toBeVisible();
    await expect(page.getByPlaceholder('you@atelier.com')).toBeVisible();
    await expect(page.getByText('Run your atelier digitally')).toBeVisible();
    await expect(page.getByRole('button', { name: /Send OTP/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('/forgot-password renders cleanly and validates empty submit', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);
    await page.goto('/forgot-password');

    await expect(page.getByRole('heading', { name: 'Forgot Password' })).toBeVisible();
    const emailInput = page.getByPlaceholder('you@atelier.com');
    await expect(emailInput).toBeVisible();

    const submitBtn = page.getByRole('button', { name: /Send Reset Code/i });
    await submitBtn.click();

    const isValid = await emailInput.evaluate((el: HTMLInputElement) => el.checkValidity());
    expect(isValid).toBe(false);
    await expect(page.getByRole('heading', { name: 'Forgot Password' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
