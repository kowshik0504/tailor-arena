import { test, expect } from '@playwright/test';
test('Check Env', async () => {
  console.log("TEST ENV EMAIL IS:", process.env.KOWSHIK_TAILOR_EMAIL);
});


