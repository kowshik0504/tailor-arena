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
const adminRoutes = require('../../routes/adminRoutes');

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

describe('Admin Routes Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/admin', adminRoutes);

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

  it('rejects unauthenticated GET /api/admin/stats with 401', async () => {
    const res = await fetch(`${baseUrl}/api/admin/stats`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects customer token on GET /api/admin/users with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439031');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439031', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects tailor token on GET /api/admin/tailors with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439032');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439032', role: 'tailor' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/tailors`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects tailor token on GET /api/admin/customers with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439032');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439032', role: 'tailor' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/customers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects customer token on GET /api/admin/orders with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439031');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439031', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects tailor token on GET /api/admin/revenue with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439032');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439032', role: 'tailor' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/revenue`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('rejects customer token on PUT /api/admin/settings with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439031');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439031', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/admin/settings`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ commissionRate: 0.05 })
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });
});
