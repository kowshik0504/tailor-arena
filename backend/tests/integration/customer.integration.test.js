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
const authRoutes = require('../../routes/authRoutes');
const bookingRoutes = require('../../routes/bookingRoutes');
const chatRoutes = require('../../routes/chatRoutes');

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

describe('Customer Routes Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api/bookings', bookingRoutes);
    app.use('/api/chat', chatRoutes);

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

  it('rejects unauthenticated GET /api/bookings/customer with 401', async () => {
    const res = await fetch(`${baseUrl}/api/bookings/customer`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects tailor token on POST /api/bookings with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439022');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439022', role: 'tailor' }, async () => {
      const res = await fetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tailorId: '507f1f77bcf86cd799439099',
          dressType: 'Shirt',
          date: '2026-12-25',
          timeSlot: '10:00 AM - 11:00 AM'
        })
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });

  it('returns 400 on GET /api/bookings/slots when tailorId or date is missing', async () => {
    const resMissingAll = await fetch(`${baseUrl}/api/bookings/slots`);
    const bodyMissingAll = await resMissingAll.json();
    assert.equal(resMissingAll.status, 400);
    assert.match(bodyMissingAll.message, /tailorId and date are required/i);

    const resMissingDate = await fetch(`${baseUrl}/api/bookings/slots?tailorId=507f1f77bcf86cd799439099`);
    const bodyMissingDate = await resMissingDate.json();
    assert.equal(resMissingDate.status, 400);
    assert.match(bodyMissingDate.message, /tailorId and date are required/i);
  });

  it('rejects unauthenticated GET /api/auth/saved-tailors with 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/saved-tailors`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects unauthenticated GET /api/auth/measurements with 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/measurements`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects unauthenticated POST /api/chat/init with 401', async () => {
    const res = await fetch(`${baseUrl}/api/chat/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tailorId: '507f1f77bcf86cd799439099' })
    });
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects tailor token on GET /api/chat/customer with 403', async () => {
    const token = signToken('507f1f77bcf86cd799439022');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439022', role: 'tailor' }, async () => {
      const res = await fetch(`${baseUrl}/api/chat/customer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      assert.equal(res.status, 403);
      assert.match(body.message, /not authorized/i);
    });
  });
});
