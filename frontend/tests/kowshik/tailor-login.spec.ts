import { test, expect } from '@playwright/test';

test('Kowshik Tailor Login', async ({ page }) => {
  await page.goto('http://localhost:5173/login');
  
  // Wait for React to fully load before typing
  await page.waitForTimeout(1500);
  
  await page.locator('input[type="email"]').fill(process.env.KOWSHIK_TAILOR_EMAIL || '');
  await page.locator('input[type="password"]').fill(process.env.KOWSHIK_TAILOR_PASSWORD || '');
  
  // Wait for the green checkmark (found account) before submitting
  await page.waitForTimeout(2000);
  
  await page.locator('button[type="submit"]').click();
  
  // We expect to see the OTP screen because of security!
  await expect(page.getByText('Dashboard')).toBeVisible({ timeout: 25000 });
});


