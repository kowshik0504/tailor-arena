const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const { roleCheck } = require('../../middleware/roleCheck');
const { protect } = require('../../middleware/auth');
const User = require('../../models/User');
const authController = require('../../controllers/authController');

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

// Mirrors Razorpay verification logic in backend/controllers/paymentController.js
function verifyRazorpaySignature({ orderId, paymentId, signature, secret, nodeEnv }) {
  if (!orderId) {
    return { ok: false, status: 400, message: 'orderId is required' };
  }
  const isProd = nodeEnv === 'production';
  if (!isProd && orderId.startsWith('mock_order_')) {
    return { ok: true, isMock: true };
  }
  if (!paymentId || !signature || !secret) {
    return { ok: false, status: 400, message: 'Missing payment verification details' };
  }
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  if (expected !== signature) {
    return { ok: false, status: 400, message: 'Invalid signature' };
  }
  return { ok: true, isMock: false };
}

describe('Security Unit Tests', () => {
  let ephemeralSecret;
  let origJwtSecret;
  let origFindById;

  beforeEach(() => {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
    origJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = ephemeralSecret;
    origFindById = User.findById;
  });

  afterEach(() => {
    if (origJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = origJwtSecret;
    }
    User.findById = origFindById;
  });

  describe('roleCheck Middleware', () => {
    it('calls next() when req.user.role matches the allowed role', () => {
      const mw = roleCheck('tailor');
      const req = { user: { role: 'tailor' } };
      const res = createMockRes();
      let nextCalled = false;

      mw(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.equal(res.body, null);
    });

    it('returns 403 when req.user.role does not match allowed role', () => {
      const mw = roleCheck('admin');
      const req = { user: { role: 'customer' } };
      const res = createMockRes();
      let nextCalled = false;

      mw(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
      assert.equal(res.body.message, 'Not authorized for this action');
    });

    it('returns 403 when req.user is missing', () => {
      const mw = roleCheck('customer');
      const req = {};
      const res = createMockRes();
      let nextCalled = false;

      mw(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
    });

    it('supports multiple allowed roles and blocks excluded roles', () => {
      const mw = roleCheck('tailor', 'admin');

      const resAdmin = createMockRes();
      let adminNext = false;
      mw({ user: { role: 'admin' } }, resAdmin, () => {
        adminNext = true;
      });
      assert.equal(adminNext, true);

      const resCustomer = createMockRes();
      let customerNext = false;
      mw({ user: { role: 'customer' } }, resCustomer, () => {
        customerNext = true;
      });
      assert.equal(customerNext, false);
      assert.equal(resCustomer.statusCode, 403);
    });
  });

  describe('protect JWT Middleware', () => {
    it('returns 401 when no token is provided in headers or query', async () => {
      const req = { headers: {}, query: {} };
      const res = createMockRes();
      let nextCalled = false;

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.message, 'Not authorized, no token');
    });

    it('returns 401 for malformed Authorization header (non-Bearer or empty Bearer)', async () => {
      for (const header of ['Basic dXNlcjpwYXNz', 'Bearer', 'Bearer ']) {
        const req = { headers: { authorization: header }, query: {} };
        const res = createMockRes();
        let nextCalled = false;

        await protect(req, res, () => {
          nextCalled = true;
        });

        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 401);
      }
    });

    it('returns 401 for an expired JWT', async () => {
      const expiredToken = jwt.sign({ id: '507f1f77bcf86cd799439011' }, ephemeralSecret, {
        expiresIn: -10,
      });
      const req = { headers: { authorization: `Bearer ${expiredToken}` }, query: {} };
      const res = createMockRes();

      await protect(req, res, () => {});

      assert.equal(res.statusCode, 401);
      assert.equal(res.body.message, 'Not authorized, token failed');
    });

    it('returns 401 when JWT is signed with the wrong secret', async () => {
      const wrongSecret = crypto.randomBytes(32).toString('hex');
      const forgedToken = jwt.sign({ id: '507f1f77bcf86cd799439011' }, wrongSecret, {
        expiresIn: '1h',
      });
      const req = { headers: { authorization: `Bearer ${forgedToken}` }, query: {} };
      const res = createMockRes();

      await protect(req, res, () => {});

      assert.equal(res.statusCode, 401);
      assert.equal(res.body.message, 'Not authorized, token failed');
    });

    it('authenticates valid JWT, attaches req.user, and calls next()', async () => {
      const fakeUser = { _id: '507f1f77bcf86cd799439011', role: 'customer', name: 'Test User' };
      User.findById = () => ({
        select: async () => fakeUser,
      });

      const validToken = jwt.sign({ id: fakeUser._id }, ephemeralSecret, { expiresIn: '1h' });
      const req = { headers: { authorization: `Bearer ${validToken}` }, query: {} };
      const res = createMockRes();
      let nextCalled = false;

      await protect(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.deepEqual(req.user, fakeUser);
    });

    it('returns 401 when valid JWT references a non-existent user', async () => {
      User.findById = () => ({
        select: async () => null,
      });

      const validToken = jwt.sign({ id: '507f1f77bcf86cd799439011' }, ephemeralSecret, {
        expiresIn: '1h',
      });
      const req = { headers: { authorization: `Bearer ${validToken}` }, query: {} };
      const res = createMockRes();

      await protect(req, res, () => {});

      assert.equal(res.statusCode, 401);
      assert.equal(res.body.message, 'Not authorized, user not found');
    });
  });

  describe('Razorpay HMAC-SHA256 Verification & Production Guard', () => {
    it('passes when HMAC-SHA256 signature matches orderId|paymentId', () => {
      const secret = crypto.randomBytes(24).toString('hex');
      const orderId = 'order_12345';
      const paymentId = 'pay_67890';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const result = verifyRazorpaySignature({
        orderId,
        paymentId,
        signature,
        secret,
        nodeEnv: 'production',
      });
      assert.equal(result.ok, true);
      assert.equal(result.isMock, false);
    });

    it('fails when orderId is tampered after signature generation', () => {
      const secret = crypto.randomBytes(24).toString('hex');
      const signature = crypto
        .createHmac('sha256', secret)
        .update('order_original|pay_123')
        .digest('hex');

      const result = verifyRazorpaySignature({
        orderId: 'order_tampered',
        paymentId: 'pay_123',
        signature,
        secret,
        nodeEnv: 'production',
      });
      assert.equal(result.ok, false);
      assert.equal(result.message, 'Invalid signature');
    });

    it('fails when paymentId is tampered after signature generation', () => {
      const secret = crypto.randomBytes(24).toString('hex');
      const signature = crypto
        .createHmac('sha256', secret)
        .update('order_123|pay_original')
        .digest('hex');

      const result = verifyRazorpaySignature({
        orderId: 'order_123',
        paymentId: 'pay_tampered',
        signature,
        secret,
        nodeEnv: 'production',
      });
      assert.equal(result.ok, false);
      assert.equal(result.message, 'Invalid signature');
    });

    it('fails with 400 when signature or paymentId is missing', () => {
      const secret = crypto.randomBytes(24).toString('hex');
      const missingSig = verifyRazorpaySignature({
        orderId: 'order_123',
        paymentId: 'pay_123',
        signature: '',
        secret,
        nodeEnv: 'production',
      });
      assert.equal(missingSig.ok, false);
      assert.equal(missingSig.status, 400);
    });

    it('blocks mock_order_ bypass when NODE_ENV === "production"', () => {
      const secret = crypto.randomBytes(24).toString('hex');

      const devBypass = verifyRazorpaySignature({
        orderId: 'mock_order_999',
        paymentId: '',
        signature: '',
        secret,
        nodeEnv: 'development',
      });
      assert.equal(devBypass.ok, true);
      assert.equal(devBypass.isMock, true);

      const prodBlocked = verifyRazorpaySignature({
        orderId: 'mock_order_999',
        paymentId: '',
        signature: '',
        secret,
        nodeEnv: 'production',
      });
      assert.equal(prodBlocked.ok, false);
      assert.equal(prodBlocked.status, 400);
    });
  });

  describe('Role Escalation Guard on Public Signup', () => {
    it('rejects role "admin" with HTTP 403 on public signup', async () => {
      const req = {
        body: {
          name: 'Privilege Escalator',
          email: 'escalate@example.com',
          password: 'temporary-test-value',
          role: 'admin',
        },
      };
      const res = createMockRes();

      await authController.sendSignupOTP(req, res);

      assert.equal(res.statusCode, 403);
      assert.equal(res.body.message, 'Cannot register as admin');
    });
  });
});
