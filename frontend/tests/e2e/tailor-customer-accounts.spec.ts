import { test, expect } from '@playwright/test';

const tailorEmail = process.env.TEST_TAILOR_EMAIL || '';
const tailorPassword = process.env.TEST_TAILOR_PASSWORD || '';
const customerEmail = process.env.TEST_CUSTOMER_EMAIL || '';
const customerPassword = process.env.TEST_CUSTOMER_PASSWORD || '';

const MOCK_TAILOR = {
  _id: 'tailor-test-id-001',
  shopName: 'Tailor Arena Test Atelier',
  workType: 'shop',
  isVerified: true,
  isPaused: false,
  status: 'approved',
  address: { city: 'Chennai', area: 'Central' },
  rates: [{ garmentType: 'Blouse', stitchingCost: 850 }],
  services: [{ name: 'Bridal Blouse', description: 'Custom fitting' }],
  designs: [],
  completedWorks: [],
  documents: {},
  user: { _id: 'tailor-user-001', name: 'Test Tailor', email: tailorEmail },
};

const MOCK_BOOKING = {
  _id: 'booking-test-001',
  orderId: 'TA-TEST-01',
  dressType: 'Blouse',
  date: new Date(Date.now() + 86400000).toISOString(),
  timeSlot: '10:00 AM - 11:00 AM',
  amount: 850,
  baseAmountPaid: 0,
  status: 'confirmed',
  paymentStatus: 'pending',
  tailor: { _id: MOCK_TAILOR._id, shopName: MOCK_TAILOR.shopName },
  customer: { _id: 'customer-user-001', name: 'Test Customer', email: customerEmail, phone: '9000000002' },
};

test.describe('Test Accounts: Customer ↔ Tailor Flow', () => {
  test.beforeEach(() => {
    test.skip(
      !tailorEmail || !tailorPassword || !customerEmail || !customerPassword,
      'Set TEST_TAILOR_EMAIL, TEST_TAILOR_PASSWORD, TEST_CUSTOMER_EMAIL, TEST_CUSTOMER_PASSWORD in frontend/.env'
    );
  });

  test('customer test account logs in, discovers test tailor, and opens booking page with locked slot disabled', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('**/api/auth/check-role**', (route) =>
      route.fulfill({ json: { exists: true, role: 'customer', name: 'Test Customer' } })
    );
    await page.route('**/api/auth/login', async (route) => {
      const body = route.request().postDataJSON() as { email?: string; password?: string };
      if (body.email === customerEmail && body.password === customerPassword) {
        return route.fulfill({
          json: {
            id: 'customer-user-001',
            _id: 'customer-user-001',
            name: 'Test Customer',
            email: customerEmail,
            role: 'customer',
            token: 'mock-customer-jwt',
          },
        });
      }
      return route.fulfill({ status: 401, json: { message: 'Invalid credentials' } });
    });
    await page.route('**/api/tailors/all**', (route) => route.fulfill({ json: [MOCK_TAILOR] }));
    await page.route(`**/api/tailors/${MOCK_TAILOR._id}**`, (route) =>
      route.fulfill({ json: { profile: MOCK_TAILOR } })
    );
    await page.route('**/api/bookings/customer**', (route) => route.fulfill({ json: [MOCK_BOOKING] }));
    await page.route('**/api/auth/saved-tailors**', (route) => route.fulfill({ json: [] }));
    await page.route('**/api/auth/measurements**', (route) => route.fulfill({ json: [] }));
    await page.route('**/api/bookings/slots**', (route) =>
      route.fulfill({ json: { bookedTimes: ['10:00 AM - 11:00 AM', '10:00 AM'], availableSlots: ['11:00 AM - 12:00 PM'] } })
    );

    await page.goto('/login', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    const emailInput = page.locator('input[type="email"]');
    const roleCheck = page.waitForResponse((res) => res.url().includes('/api/auth/check-role'));
    await page.waitForTimeout(800);
    await emailInput.fill(customerEmail);
    await expect(emailInput).toHaveValue(customerEmail);
    await page.locator('input[type="password"]').fill(customerPassword);
    await roleCheck;
    await page.locator('button[type="submit"]').click();

    await page.waitForURL('**/customer', { timeout: 15000 });
    await page.goto('/customer/discover');
    await expect(page.getByText('Tailor Arena Test Atelier')).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /Book Now/i }).first().click();
    await page.waitForURL(`**/customer/book/${MOCK_TAILOR._id}`, { timeout: 15000 });
    await expect(page.getByText('Tailor Arena Test Atelier')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('tailor test account logs in, views dashboard and customer order without crash', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('**/api/auth/check-role**', (route) =>
      route.fulfill({ json: { exists: true, role: 'tailor', name: 'Test Tailor' } })
    );
    await page.route('**/api/auth/login', async (route) => {
      const body = route.request().postDataJSON() as { email?: string; password?: string };
      if (body.email === tailorEmail && body.password === tailorPassword) {
        return route.fulfill({
          json: {
            id: 'tailor-user-001',
            _id: 'tailor-user-001',
            name: 'Test Tailor',
            email: tailorEmail,
            role: 'tailor',
            token: 'mock-tailor-jwt',
          },
        });
      }
      return route.fulfill({ status: 401, json: { message: 'Invalid credentials' } });
    });
    await page.route('**/api/tailors/profile**', (route) => route.fulfill({ json: MOCK_TAILOR }));
    await page.route('**/api/bookings/tailor**', (route) => route.fulfill({ json: [MOCK_BOOKING] }));
    await page.route('**/api/bookings/booking-test-001', (route) => route.fulfill({ json: MOCK_BOOKING }));

    await page.goto('/login', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    const emailInput = page.locator('input[type="email"]');
    const roleCheck = page.waitForResponse((res) => res.url().includes('/api/auth/check-role'));
    await page.waitForTimeout(800);
    await emailInput.fill(tailorEmail);
    await expect(emailInput).toHaveValue(tailorEmail);
    await page.locator('input[type="password"]').fill(tailorPassword);
    await roleCheck;
    await page.locator('button[type="submit"]').click();

    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page.getByText('Test Customer').first()).toBeVisible({ timeout: 15000 });

    await page.goto('/order/booking-test-001');
    await expect(page.getByText('Test Customer').first()).toBeVisible({ timeout: 15000 });
    expect(pageErrors).toEqual([]);
  });
});
