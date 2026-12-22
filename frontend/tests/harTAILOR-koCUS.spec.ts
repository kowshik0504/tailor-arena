import { test, expect } from '@playwright/test';

test('Kowshik Customer books Harini Tailor', async ({ page }) => {
  const email = process.env.KOWSHIK_CUSTOMER_EMAIL;
  const password = process.env.KOWSHIK_CUSTOMER_PASSWORD;
  test.skip(!email || !password, 'KOWSHIK_CUSTOMER_EMAIL and KOWSHIK_CUSTOMER_PASSWORD must be set');

  // 1. Log in as Kowshik Customer
  await page.goto('/login');
  
  await page.waitForTimeout(1500); // React hydration
  await page.locator('input[type="email"]').fill(email!);
  await page.locator('input[type="password"]').fill(password!);
  
  await page.waitForTimeout(2000); // Wait for role check
  await page.locator('button[type="submit"]').click();
  
  // Wait for Dashboard to appear, confirming 2FA bypass worked
  await page.waitForURL('**/customer', { timeout: 25000 });

  // 2. Navigate to Discover
  await page.goto('/customer/discover');
  await page.waitForTimeout(2000);
  
  // 3. Search for Harini Tailor
  await page.getByPlaceholder('Search ateliers, styles, or designers...').fill('Harini');
  await page.waitForTimeout(1500); // Let search filter
  
  // Click Book Now
  const slotsResponse = page.waitForResponse(response => response.url().includes('/bookings/slots'), { timeout: 30000 });
  await page.getByRole('button', { name: /Book Now/i }).first().click();
  
  // 4. Booking Flow
  await page.waitForURL('**/customer/book/**');
  await slotsResponse; // Wait for backend to return booked slots
  await page.waitForTimeout(1000); // Small UI buffer
  
  // Pick a slot
  await page.locator('button:not([disabled]):has-text("AM"), button:not([disabled]):has-text("PM")').first().click();
  
  // Click Review Booking
  await page.getByRole('button', { name: 'Review Booking' }).click();
  await page.waitForTimeout(1500);
  
  // Confirm Booking
  await page.getByRole('button', { name: 'Confirm Booking' }).click();
  await page.getByRole('button', { name: 'Pay Online' }).waitFor({ state: 'visible', timeout: 15000 });
  await page.getByRole('button', { name: 'Pay Online' }).click();
  await page.getByRole('button', { name: 'View Order Details' }).waitFor({ state: 'visible', timeout: 15000 });
  await page.getByRole('button', { name: 'View Order Details' }).click();
  
  // Verify order details page
  await expect(page.url()).toContain('/customer/order/');
});




