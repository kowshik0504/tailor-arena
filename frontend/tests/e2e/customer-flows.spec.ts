import { test, expect, type Page } from '@playwright/test';

const MOCK_TAILORS = [
  {
    _id: 'tailor-mock-1',
    shopName: 'Royal Zari Atelier',
    workType: 'shop',
    isVerified: true,
    isPaused: false,
    address: { area: 'Banjara Hills', city: 'Hyderabad' },
    user: { name: 'Aarav Mehta' },
    rates: [{ dressType: 'Bridal Lehenga', stitchingCost: 4500 }],
    services: [{ name: 'Custom Bridal Couture' }],
    designs: [],
    documents: {},
  },
  {
    _id: 'tailor-mock-2',
    shopName: 'Linen & Loom Studio',
    workType: 'home',
    isVerified: true,
    isPaused: false,
    address: { area: 'Indiranagar', city: 'Bengaluru' },
    user: { name: 'Meera Nair' },
    rates: [{ dressType: 'Formal Shirt', stitchingCost: 850 }],
    services: [{ name: 'Bespoke Menswear' }],
    designs: [],
    documents: {},
  },
];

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

test.describe('Customer Flows', () => {
  test('landing page / loads cleanly and links to login and signup', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Tailor Arena/i })).toBeVisible({ timeout: 10000 });
    const exploreLink = page.locator('a[href="/login"]');
    await expect(exploreLink).toBeVisible({ timeout: 10000 });

    await exploreLink.click();
    await page.waitForURL('**/login', { timeout: 15000 });
    await expect(page.locator('a[href="/signup"]')).toBeVisible();
    await expect(page.locator('a[href="/forgot-password"]')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('/customer/discover loads publicly with mocked tailors and search filtering works', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);

    await page.route('**/api/tailors/all', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_TAILORS),
      });
    });

    await page.goto('/customer/discover');

    await expect(page.getByText('Royal Zari Atelier')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Linen & Loom Studio')).toBeVisible();

    const searchInput = page.getByPlaceholder('Search ateliers, styles, or garments...');
    await searchInput.fill('Royal Zari');

    await expect(page.getByText('Royal Zari Atelier')).toBeVisible();
    await expect(page.getByText('Linen & Loom Studio')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('/customer-signup renders real OTP signup form without dummy prefill', async ({ page }) => {
    const { consoleErrors, pageErrors } = trackRuntimeErrors(page);
    await page.goto('/customer-signup');

    await expect(page.getByRole('heading', { name: 'Create your customer profile' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Account & personal details' })).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Riya Malhotra');

    const textInputs = page.locator('input');
    const count = await textInputs.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      const val = await textInputs.nth(i).inputValue();
      expect(val).toBe('');
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('mobile viewport (390x844) renders landing and login without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Tailor Arena/i })).toBeVisible({ timeout: 10000 });
    const landingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(landingOverflow).toBe(false);

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    const loginOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(loginOverflow).toBe(false);
  });
});
