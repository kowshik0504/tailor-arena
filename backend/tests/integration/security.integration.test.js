const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
}

const User = require('../../models/User');
const authRoutes = require('../../routes/authRoutes');
const tailorRoutes = require('../../routes/tailorRoutes');
const bookingRoutes = require('../../routes/bookingRoutes');
const paymentRoutes = require('../../routes/paymentRoutes');
const adminRoutes = require('../../routes/adminRoutes');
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

function createTestApp(customPaymentRoutes = paymentRoutes) {
  const app = express();
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ].filter(Boolean);

  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || /^https:\/\/[^/]+\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
  }));
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ limit: '15mb', extended: true }));

  app.get('/api/health', (req, res) => {
    const dbState = mongoose.connection.readyState;
    res.json({
      status: dbState === 1 ? 'ok' : 'degraded',
      db: dbState === 1 ? 'connected' : 'disconnected',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tailors', tailorRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/payments', customPaymentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/chat', chatRoutes);

  return app;
}

describe('Security & Platform Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createTestApp();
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

  it('returns 200 JSON from GET /api/health matching server.js contract', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.ok(['ok', 'degraded'].includes(body.status));
    assert.equal(
      body.status,
      mongoose.connection.readyState === 1 ? 'ok' : 'degraded'
    );
    assert.equal(
      body.db,
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    );
    assert.equal(typeof body.uptime, 'number');
    assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
  });

  it('allows CORS for http://localhost:5173 and https://tailor-arena.vercel.app', async () => {
    for (const origin of ['http://localhost:5173', 'https://tailor-arena.vercel.app']) {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: origin }
      });

      assert.equal(res.status, 200);
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
      assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
    }
  });

  it('rejects malformed Bearer token with 401 on protected endpoint', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer malformed.jwt.token' }
    });
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('rejects tampered JWT signature with 401 on protected endpoint', async () => {
    const validToken = signToken('507f1f77bcf86cd799439041');
    const parts = validToken.split('.');
    const lastChar = parts[2].slice(-1);
    const tamperedSig = parts[2].slice(0, -1) + (lastChar === 'A' ? 'B' : 'A');
    const tamperedToken = `${parts[0]}.${parts[1]}.${tamperedSig}`;

    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${tamperedToken}` }
    });
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.match(body.message, /not authorized/i);
  });

  it('blocks role escalation on POST /api/auth/send-otp when role is admin', async () => {
    const res = await fetch(`${baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'escalation-test@example.com',
        password: crypto.randomBytes(12).toString('hex'),
        role: 'admin'
      })
    });
    const body = await res.json();

    assert.ok(res.status === 400 || res.status === 403);
    assert.equal(res.status, 403);
    assert.match(body.message, /admin/i);
  });

  it('returns 400 (not 500) on POST /api/payments/verify-payment with missing razorpay_order_id', async () => {
    const token = signToken('507f1f77bcf86cd799439042');
    await withStubbedUser({ _id: '507f1f77bcf86cd799439042', role: 'customer' }, async () => {
      const res = await fetch(`${baseUrl}/api/payments/verify-payment`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          bookingId: '507f1f77bcf86cd799439099'
        })
      });
      const body = await res.json();

      assert.equal(res.status, 400);
      assert.equal(body.success, false);
    });
  });

  it('rejects mock/invalid signature on POST /api/payments/verify-payment when NODE_ENV=production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevRzpSecret = process.env.RAZORPAY_KEY_SECRET;
    const controllerPath = require.resolve('../../controllers/paymentController');
    const routesPath = require.resolve('../../routes/paymentRoutes');

    let prodServer;
    try {
      process.env.NODE_ENV = 'production';
      process.env.RAZORPAY_KEY_SECRET = crypto.randomBytes(16).toString('hex');

      delete require.cache[controllerPath];
      delete require.cache[routesPath];
      const prodPaymentRoutes = require('../../routes/paymentRoutes');
      const prodApp = createTestApp(prodPaymentRoutes);

      const prodBaseUrl = await new Promise((resolve) => {
        prodServer = prodApp.listen(0, '127.0.0.1', () => {
          const { port } = prodServer.address();
          resolve(`http://127.0.0.1:${port}`);
        });
      });

      const token = signToken('507f1f77bcf86cd799439043');
      await withStubbedUser({ _id: '507f1f77bcf86cd799439043', role: 'customer' }, async () => {
        const res = await fetch(`${prodBaseUrl}/api/payments/verify-payment`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            razorpay_order_id: 'mock_order_123456',
            razorpay_payment_id: 'pay_invalid_123',
            razorpay_signature: 'invalid_signature_hex',
            bookingId: '507f1f77bcf86cd799439099'
          })
        });
        const body = await res.json();

        assert.equal(res.status, 400);
        assert.equal(body.success, false);
        assert.match(body.message, /invalid signature/i);
      });
    } finally {
      if (prodServer) {
        await new Promise((resolve) => prodServer.close(resolve));
      }
      if (prevNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = prevNodeEnv;
      }
      if (prevRzpSecret === undefined) {
        delete process.env.RAZORPAY_KEY_SECRET;
      } else {
        process.env.RAZORPAY_KEY_SECRET = prevRzpSecret;
      }
      delete require.cache[controllerPath];
      delete require.cache[routesPath];
    }
  });

  it('returns 404 without crashing or leaking stack traces on unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route-that-does-not-exist`);
    const text = await res.text();

    assert.equal(res.status, 404);
    assert.equal(text.includes('Error:'), false);
    assert.equal(text.includes('node_modules'), false);
  });
});
