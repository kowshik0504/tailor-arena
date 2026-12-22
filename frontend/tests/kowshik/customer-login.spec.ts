import { test, expect } from '@playwright/test';

test('Kowshik Customer Login', async ({ page }) => {
  await page.goto('http://localhost:5173/login');
  
  await page.waitForTimeout(1500);
  
  await page.locator('input[type="email"]').fill(process.env.KOWSHIK_CUSTOMER_EMAIL || '');
  await page.locator('input[type="password"]').fill(process.env.KOWSHIK_CUSTOMER_PASSWORD || '');
  
  await page.waitForTimeout(2000);
  await page.locator('button[type="submit"]').click();
  
  await expect(page.getByText('Dashboard')).toBeVisible({ timeout: 25000 });
});


