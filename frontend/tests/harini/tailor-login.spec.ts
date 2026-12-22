import { test, expect } from '@playwright/test';

test('Harini Tailor Login', async ({ page }) => {
  await page.goto('http://localhost:5173/login');
  await page.waitForTimeout(1500);
  await page.locator('input[type="email"]').fill(process.env.HARINI_TAILOR_EMAIL || '');
  await page.locator('input[type="password"]').fill(process.env.HARINI_TAILOR_PASSWORD || '');
  await page.waitForTimeout(2000);
  await page.locator('button[type="submit"]').click();
  
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'harini-error.png' });
  await expect(page.getByText('Dashboard')).toBeVisible({ timeout: 25000 });
});

