const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const upload = require('../../middleware/upload');
const TailorProfile = require('../../models/TailorProfile');

const { normalizeUploadPath } = upload;

// Pure business-logic helpers matching backend/controllers/tailorController.js & paymentController.js
function validateWalletAmount(rawAmount) {
  const numAmount = Number(rawAmount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return { valid: false, message: 'Amount must be a positive finite number' };
  }
  return { valid: true, numAmount };
}

function computeDepositResult({ currentBalance = 0, payLater = false, paid = false, activationFeeTriggered = false, rawAmount }) {
  const check = validateWalletAmount(rawAmount);
  if (!check.valid) return { ok: false, message: check.message };

  let finalAmount = check.numAmount;
  let nextPaid = paid;
  let nextTriggered = activationFeeTriggered;

  if (payLater && !paid && !activationFeeTriggered && check.numAmount >= 199) {
    finalAmount = check.numAmount - 199;
    nextPaid = true;
    nextTriggered = true;
  }

  return {
    ok: true,
    balance: (currentBalance || 0) + finalAmount,
    credited: finalAmount,
    paid: nextPaid,
    activationFeeTriggered: nextTriggered,
  };
}

function computeWithdrawResult({ currentBalance = 0, withdrawals = [], rawAmount, now = new Date() }) {
  const check = validateWalletAmount(rawAmount);
  if (!check.valid) return { ok: false, message: check.message };

  if ((currentBalance || 0) < check.numAmount) {
    return { ok: false, message: 'Insufficient balance' };
  }

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());

  const todayWithdrawals = withdrawals.filter((w) => new Date(w.date) >= todayStart).length;
  const weekWithdrawals = withdrawals.filter((w) => new Date(w.date) >= weekStart).length;

  if (todayWithdrawals >= 1) {
    return { ok: false, message: 'Daily withdrawal limit reached (Max 1/day)' };
  }
  if (weekWithdrawals >= 5) {
    return { ok: false, message: 'Weekly withdrawal limit reached (Max 5/week)' };
  }

  return {
    ok: true,
    balance: currentBalance - check.numAmount,
    withdrawal: { amount: check.numAmount, status: 'pending' },
  };
}

function calculateCommission(amount, commissionRate = 0.07) {
  const platformFee = Number((amount * commissionRate).toFixed(2));
  const tailorShare = Number((amount - platformFee).toFixed(2));
  return { platformFee, tailorShare };
}

describe('Tailor Unit Tests', () => {
  describe('normalizeUploadPath', () => {
    it('normalizes Windows backslash upload paths to /uploads/...', () => {
      const winPath = 'C:\\Users\\dev\\tailor\\backend\\uploads\\tailor@example.com\\shop.jpg';
      assert.equal(normalizeUploadPath(winPath), '/uploads/tailor@example.com/shop.jpg');
    });

    it('normalizes Linux forward-slash upload paths to /uploads/...', () => {
      const linuxPath = '/var/www/tailor/backend/uploads/shop1/machine.png';
      assert.equal(normalizeUploadPath(linuxPath), '/uploads/shop1/machine.png');
    });

    it('preserves nested email folders inside uploads', () => {
      const nested = 'uploads\\master.tailor+1@example.com\\docs\\aadhar-front.pdf';
      assert.equal(normalizeUploadPath(nested), '/uploads/master.tailor+1@example.com/docs/aadhar-front.pdf');
    });

    it('handles absolute paths without /uploads/ segment', () => {
      assert.equal(normalizeUploadPath('/tmp/custom/avatar.png'), '/tmp/custom/avatar.png');
      assert.equal(normalizeUploadPath('D:\\temp\\avatar.png'), '/D:/temp/avatar.png');
    });

    it('returns empty string for empty, null, or undefined inputs', () => {
      assert.equal(normalizeUploadPath(''), '');
      assert.equal(normalizeUploadPath(null), '');
      assert.equal(normalizeUploadPath(undefined), '');
    });

    it('keeps already-normalized /uploads/... paths unchanged', () => {
      assert.equal(
        normalizeUploadPath('/uploads/user@example.com/profile.webp'),
        '/uploads/user@example.com/profile.webp'
      );
    });
  });

  describe('TailorProfile Mongoose Schema Validation', () => {
    const baseProfile = () => ({
      user: new mongoose.Types.ObjectId(),
      workType: 'shop',
      registrationFee: 199,
      shopName: 'Royal Needle Studio',
    });

    it('validates a valid TailorProfile with shopName and workType "shop"', () => {
      const doc = new TailorProfile(baseProfile());
      assert.equal(doc.validateSync(), undefined);
      assert.equal(doc.shopName, 'Royal Needle Studio');
      assert.equal(doc.status, 'pending');
    });

    it('accepts workType "home" and rejects invalid workType values', () => {
      const homeDoc = new TailorProfile({ ...baseProfile(), workType: 'home' });
      assert.equal(homeDoc.validateSync(), undefined);

      const badDoc = new TailorProfile({ ...baseProfile(), workType: 'van' });
      const err = badDoc.validateSync();
      assert.ok(err);
      assert.ok(err.errors.workType);
    });

    it('requires user, workType, and registrationFee', () => {
      const emptyDoc = new TailorProfile({});
      const err = emptyDoc.validateSync();
      assert.ok(err);
      assert.ok(err.errors.user);
      assert.ok(err.errors.workType);
      assert.ok(err.errors.registrationFee);
    });

    it('accepts withdrawals[].status including "rejected", "pending", "completed", "failed"', () => {
      const doc = new TailorProfile({
        ...baseProfile(),
        withdrawals: [
          { amount: 250, status: 'pending' },
          { amount: 500, status: 'completed' },
          { amount: 100, status: 'failed' },
          { amount: 300, status: 'rejected' },
        ],
      });
      assert.equal(doc.validateSync(), undefined);
      assert.equal(doc.withdrawals[3].status, 'rejected');
    });

    it('rejects invalid withdrawals[].status enum values', () => {
      const doc = new TailorProfile({
        ...baseProfile(),
        withdrawals: [{ amount: 200, status: 'cancelled' }],
      });
      const err = doc.validateSync();
      assert.ok(err);
      assert.ok(err.errors['withdrawals.0.status']);
    });

    it('accepts all expected pendingFields keys (phone, shopNumber, houseDetails, documentUrl, reason, rates, addons)', () => {
      const doc = new TailorProfile({
        ...baseProfile(),
        pendingFields: {
          shopName: 'Royal Needle Pro',
          phone: '9876543210',
          shopNumber: '12B',
          houseDetails: '2nd Floor, Silk Lane',
          documentUrl: '/uploads/tailor@example.com/id.pdf',
          reason: 'Relocated shop address',
          rates: [{ dressType: 'Kurta', stitchingCost: 600, alterationRate: 150 }],
          addons: [{ name: 'Express 24h', price: 200 }],
        },
      });
      assert.equal(doc.validateSync(), undefined);
      assert.equal(doc.pendingFields.phone, '9876543210');
      assert.equal(doc.pendingFields.shopNumber, '12B');
      assert.equal(doc.pendingFields.houseDetails, '2nd Floor, Silk Lane');
      assert.equal(doc.pendingFields.documentUrl, '/uploads/tailor@example.com/id.pdf');
      assert.equal(doc.pendingFields.reason, 'Relocated shop address');
      assert.equal(doc.pendingFields.rates.length, 1);
      assert.equal(doc.pendingFields.addons.length, 1);
    });
  });

  describe('Wallet Guards & Commission Math', () => {
    it('rejects 0, negative, NaN, and Infinity amounts for deposit and withdrawal', () => {
      for (const bad of [0, -1, -250.5, NaN, Infinity, -Infinity, 'abc', null]) {
        assert.equal(computeDepositResult({ rawAmount: bad }).ok, false);
        assert.equal(computeWithdrawResult({ currentBalance: 1000, rawAmount: bad }).ok, false);
      }
    });

    it('deducts ₹199 activation fee on first payLater deposit >= 199 and skips when < 199', () => {
      const small = computeDepositResult({
        currentBalance: 0,
        payLater: true,
        paid: false,
        activationFeeTriggered: false,
        rawAmount: 150,
      });
      assert.equal(small.ok, true);
      assert.equal(small.balance, 150);
      assert.equal(small.paid, false);

      const activating = computeDepositResult({
        currentBalance: 0,
        payLater: true,
        paid: false,
        activationFeeTriggered: false,
        rawAmount: 500,
      });
      assert.equal(activating.ok, true);
      assert.equal(activating.credited, 301);
      assert.equal(activating.balance, 301);
      assert.equal(activating.paid, true);
      assert.equal(activating.activationFeeTriggered, true);
    });

    it('rejects withdrawal when walletBalance is insufficient', () => {
      const res = computeWithdrawResult({ currentBalance: 400, rawAmount: 401 });
      assert.equal(res.ok, false);
      assert.equal(res.message, 'Insufficient balance');
    });

    it('allows full balance withdrawal and enforces daily limit (max 1/day)', () => {
      const now = new Date('2026-06-15T10:00:00.000Z');
      const first = computeWithdrawResult({ currentBalance: 500, withdrawals: [], rawAmount: 500, now });
      assert.equal(first.ok, true);
      assert.equal(first.balance, 0);
      assert.equal(first.withdrawal.status, 'pending');

      const second = computeWithdrawResult({
        currentBalance: 500,
        withdrawals: [{ amount: 100, date: new Date('2026-06-15T08:00:00.000Z') }],
        rawAmount: 100,
        now,
      });
      assert.equal(second.ok, false);
      assert.match(second.message, /Daily withdrawal limit/);
    });

    it('computes 7% platform commission and 93% tailor share accurately', () => {
      const exact = calculateCommission(1000);
      assert.equal(exact.platformFee, 70);
      assert.equal(exact.tailorShare, 930);

      const zero = calculateCommission(0);
      assert.equal(zero.platformFee, 0);
      assert.equal(zero.tailorShare, 0);
    });

    it('rounds 7% commission and tailor share cleanly on fractional amounts', () => {
      const odd = calculateCommission(999);
      assert.equal(odd.platformFee, 69.93);
      assert.equal(odd.tailorShare, 929.07);
      assert.equal(Number((odd.platformFee + odd.tailorShare).toFixed(2)), 999);
    });
  });
});
