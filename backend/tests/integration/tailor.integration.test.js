const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

const User = require('../../models/User');
const TailorProfile = require('../../models/TailorProfile');
const tailorRoutes = require('../../routes/tailorRoutes');

function signToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

async function withStubbedUser(fakeUser, fn) {
  const originalFindById = User.findById;
  User.findById = () => ({
    select: async () => fakeUser
  });
  try {
    return await fn();
  } finally {
    User.findById = originalFindById;
  }
}

describe('Tailor Routes Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/tailors', tailorRoutes);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('rejects unauthenticated GET /api/tailors/profile with 401', async () => {
    const res = await fetch(`${baseUrl}/api/tailors/profile`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects customer token on GET /api/tailors/profile with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439011');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439011', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/tailors/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects customer token on GET /api/tailors/reports with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439011');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439011', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/tailors/reports`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects customer token on PUT /api/tailors/rates with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439011');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439011', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/tailors/rates`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rates: [] })
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects customer token on POST /api/tailors/wallet/withdraw with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439011');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439011', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/tailors/wallet/withdraw`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ amount: 100 })
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects unauthenticated POST /api/tailors/register-onboarding with 401', async () => {
    const res = await fetch(`${baseUrl}/api/tailors/register-onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shopName: 'Test Shop' })
    });
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('does not bypass auth or expose raw tailor docs on GET /api/tailors/debug-docs', async () => {
    const originalFindById = TailorProfile.findById;
    const originalFind = TailorProfile.find;
    let findAllCalled = false;

    TailorProfile.find = () => {
      findAllCalled = true;
      return Promise.resolve([]);
    };
    TailorProfile.findById = () => ({
      populate: async () => null
    });

    try {
      const res = await fetch(`${baseUrl}/api/tailors/debug-docs`);
      const text = await res.text();

      assert.notEqual(res.status, 200);
      assert.equal(res.status, 404);
      assert.equal(findAllCalled, false);
      assert.equal(text.includes('aadharDocUrl'), false);
      assert.equal(text.includes('govtIdUrl'), false);
      assert.equal(text.includes('aadharNumber'), false);
    } finally {
      TailorProfile.findById = originalFindById;
      TailorProfile.find = originalFind;
    }
  });
});
