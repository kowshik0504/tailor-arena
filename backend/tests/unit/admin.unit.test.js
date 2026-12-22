const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const PlatformSetting = require('../../models/PlatformSetting');
const AdminAlert = require('../../models/AdminAlert');

// Mirrors backend/controllers/adminController.js & adminReports.js
function categorizeOrderStats(orders = []) {
  return {
    total: orders.length,
    active: orders.filter((o) => !['completed', 'handed_over', 'cancelled'].includes(o.status)).length,
    completed: orders.filter((o) => ['completed', 'handed_over'].includes(o.status)).length,
    cancelled: orders.filter((o) => o.status === 'cancelled').length,
  };
}

function calculateMoMGrowth(currentValue, previousValue) {
  if (!previousValue || previousValue <= 0) {
    return '+0%';
  }
  const growth = ((currentValue - previousValue) / previousValue) * 100;
  return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
}

function calculateAdminRevenueKpis(bookings = [], paidTailors = [], commissionRatePercent = 7) {
  const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
  const rate = (commissionRatePercent ?? 7) / 100;
  const grossBookingRevenue = activeBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
  const paidBookingRevenue = activeBookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + (b.amount || 0), 0);
  const platformCommission = Math.round(paidBookingRevenue * rate);
  const tailorRevenue = Math.round(paidBookingRevenue - platformCommission);
  const activationFees = paidTailors.reduce((sum, t) => sum + (t.registrationFee || 199), 0);
  const totalRevenue = platformCommission + activationFees;

  return {
    totalRevenue,
    grossBookingRevenue,
    paidBookingRevenue,
    platformCommission,
    tailorRevenue,
    activationFees,
  };
}

describe('Admin Unit Tests', () => {
  describe('PlatformSetting Mongoose Schema Validation', () => {
    it('provides expected platform defaults (platformName, commissionRate, registrationFee, flags)', () => {
      const settings = new PlatformSetting({});
      assert.equal(settings.validateSync(), undefined);
      assert.equal(settings.platformName, 'Tailor Arena');
      assert.equal(settings.commissionRate, 7);
      assert.equal(settings.registrationFee, 199);
      assert.equal(settings.maintenanceMode, false);
      assert.equal(settings.autoApproveVerified, false);
    });

    it('provides expected operational and notification defaults', () => {
      const settings = new PlatformSetting({});
      assert.equal(settings.bookingServiceCharge, 5);
      assert.equal(settings.premiumBookingAddon, 49);
      assert.equal(settings.payoutCycleDays, 7);
      assert.equal(settings.requireGovtId, true);
      assert.equal(settings.notifications.newTailors, true);
      assert.equal(settings.notifications.newCustomers, false);
    });

    it('accepts custom PlatformSetting overrides cleanly', () => {
      const settings = new PlatformSetting({
        platformName: 'Tailor Arena Pro',
        commissionRate: 10,
        registrationFee: 299,
        maintenanceMode: true,
        autoApproveVerified: true,
      });
      assert.equal(settings.validateSync(), undefined);
      assert.equal(settings.commissionRate, 10);
      assert.equal(settings.registrationFee, 299);
      assert.equal(settings.maintenanceMode, true);
      assert.equal(settings.autoApproveVerified, true);
    });
  });

  describe('AdminAlert Mongoose Schema Validation', () => {
    const validAlert = () => ({
      title: 'Payment Failure Spike',
      description: 'Multiple Razorpay signature checks failed in last hour',
      type: 'payment_failure',
    });

    it('validates a valid AdminAlert and applies severity/status/notes defaults', () => {
      const alert = new AdminAlert(validAlert());
      assert.equal(alert.validateSync(), undefined);
      assert.equal(alert.severity, 'medium');
      assert.equal(alert.status, 'pending');
      assert.equal(alert.resolutionNotes, '');
    });

    it('requires title, description, and type', () => {
      const alert = new AdminAlert({});
      const err = alert.validateSync();
      assert.ok(err);
      assert.ok(err.errors.title);
      assert.ok(err.errors.description);
      assert.ok(err.errors.type);
    });

    it('accepts all valid alert types and referenceModels', () => {
      const types = [
        'freemium_expiring',
        'payment_failure',
        'verification_delay',
        'customer_support',
        'suspicious_activity',
      ];
      for (const type of types) {
        const alert = new AdminAlert({
          ...validAlert(),
          type,
          severity: 'high',
          referenceModel: 'Booking',
          referenceId: new mongoose.Types.ObjectId(),
        });
        assert.equal(alert.validateSync(), undefined);
      }
    });

    it('rejects invalid type, severity, status, and referenceModel enums', () => {
      const bad = new AdminAlert({
        ...validAlert(),
        type: 'unknown_type',
        severity: 'critical',
        status: 'ignored',
        referenceModel: 'Invoice',
      });
      const err = bad.validateSync();
      assert.ok(err);
      assert.ok(err.errors.type);
      assert.ok(err.errors.severity);
      assert.ok(err.errors.status);
      assert.ok(err.errors.referenceModel);
    });
  });

  describe('Booking Status Categorization & Revenue/MoM Analytics', () => {
    it('excludes handed_over, completed, and cancelled from active bookings', () => {
      const orders = [
        { status: 'pending' },
        { status: 'acknowledged' },
        { status: 'confirmed' },
        { status: 'in-progress' },
        { status: 'delayed' },
        { status: 'hold' },
        { status: 'handed_over' },
        { status: 'completed' },
        { status: 'cancelled' },
      ];
      const stats = categorizeOrderStats(orders);
      assert.equal(stats.total, 9);
      assert.equal(stats.active, 6);
      assert.equal(stats.completed, 2);
      assert.equal(stats.cancelled, 1);
    });

    it('counts handed_over orders under completed and not under active', () => {
      const stats = categorizeOrderStats([{ status: 'handed_over' }, { status: 'handed_over' }]);
      assert.equal(stats.active, 0);
      assert.equal(stats.completed, 2);
    });

    it('returns all zeros for empty orders array', () => {
      assert.deepEqual(categorizeOrderStats([]), {
        total: 0,
        active: 0,
        completed: 0,
        cancelled: 0,
      });
    });

    it('calculates positive MoM growth percentage with 1 decimal place', () => {
      assert.equal(calculateMoMGrowth(150, 100), '+50.0%');
      assert.equal(calculateMoMGrowth(115, 100), '+15.0%');
    });

    it('calculates negative MoM growth percentage cleanly', () => {
      assert.equal(calculateMoMGrowth(75, 100), '-25.0%');
      assert.equal(calculateMoMGrowth(0, 80), '-100.0%');
    });

    it('handles zero MoM growth when current equals previous', () => {
      assert.equal(calculateMoMGrowth(100, 100), '+0.0%');
    });

    it('handles division-by-zero safely when previous month is 0 or negative', () => {
      assert.equal(calculateMoMGrowth(500, 0), '+0%');
      assert.equal(calculateMoMGrowth(0, 0), '+0%');
      assert.equal(calculateMoMGrowth(100, -10), '+0%');
    });

    it('computes platform commission, tailor revenue, and activation fees while excluding cancelled bookings', () => {
      const bookings = [
        { status: 'confirmed', paymentStatus: 'paid', amount: 1000 },
        { status: 'completed', paymentStatus: 'paid', amount: 500 },
        { status: 'pending', paymentStatus: 'pending', amount: 800 },
        { status: 'cancelled', paymentStatus: 'paid', amount: 2000 },
      ];
      const paidTailors = [{ registrationFee: 199 }, { registrationFee: 199 }];
      const kpis = calculateAdminRevenueKpis(bookings, paidTailors, 7);

      assert.equal(kpis.grossBookingRevenue, 2300);
      assert.equal(kpis.paidBookingRevenue, 1500);
      assert.equal(kpis.platformCommission, 105); // Math.round(1500 * 0.07)
      assert.equal(kpis.tailorRevenue, 1395);
      assert.equal(kpis.activationFees, 398);
      assert.equal(kpis.totalRevenue, 503);
    });

    it('defaults tailor registrationFee to 199 when omitted in revenue aggregation', () => {
      const kpis = calculateAdminRevenueKpis([], [{}], 7);
      assert.equal(kpis.activationFees, 199);
      assert.equal(kpis.totalRevenue, 199);
    });
  });
});
