const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Booking = require('../../models/Booking');
const User = require('../../models/User');

// Mirrors backend/controllers/bookingController.js
const DEFAULT_SLOTS = [
  '9:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '2:00 PM - 3:00 PM',
  '3:00 PM - 4:00 PM',
  '4:00 PM - 5:00 PM',
  '5:00 PM - 6:00 PM',
];

function getDayRange(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return null;

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const iso = dateInput.trim();
    return {
      start: new Date(`${iso}T00:00:00.000Z`),
      end: new Date(`${iso}T23:59:59.999Z`),
    };
  }

  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function getRemainingAmount(booking) {
  const total = Number(booking?.amount) || 0;
  const paidBase = Math.min(Number(booking?.baseAmountPaid) || 0, total);
  return Math.max(0, total - paidBase);
}

function computeOnlineAdvance(totalAmount, requestedBase) {
  const total = Math.max(0, Number(totalAmount) || 0);
  const base = requestedBase !== undefined ? Number(requestedBase) : Math.min(500, total);
  return Math.max(0, Math.min(base || 0, total));
}

function filterAvailableSlots(existingBookings = []) {
  const activeBookings = existingBookings.filter(
    (b) => !['cancelled', 'completed', 'handed_over'].includes(b.status)
  );
  const bookedTimes = Array.from(new Set(activeBookings.map((b) => String(b.timeSlot || '').trim())));
  const availableSlots = DEFAULT_SLOTS.filter((slot) => !bookedTimes.includes(slot));
  return { bookedTimes, availableSlots };
}

describe('Customer Unit Tests', () => {
  describe('Booking Mongoose Schema Validation', () => {
    const baseBooking = () => ({
      customer: new mongoose.Types.ObjectId(),
      tailor: new mongoose.Types.ObjectId(),
      dressType: 'Sherwani',
      date: new Date('2026-06-20T10:00:00.000Z'),
      timeSlot: '10:00 AM - 11:00 AM',
      amount: 1500,
    });

    it('defaults baseAmountPaid to 0 (never 500) and status to "confirmed"', () => {
      const booking = new Booking(baseBooking());
      assert.equal(booking.validateSync(), undefined);
      assert.equal(booking.baseAmountPaid, 0);
      assert.equal(booking.status, 'confirmed');
      assert.equal(booking.paymentStatus, 'pending');
    });

    it('accepts all valid booking status enum values', () => {
      const validStatuses = [
        'pending',
        'acknowledged',
        'confirmed',
        'in-progress',
        'delayed',
        'hold',
        'completed',
        'handed_over',
        'cancelled',
      ];
      for (const status of validStatuses) {
        const booking = new Booking({ ...baseBooking(), status });
        assert.equal(booking.validateSync(), undefined, `Expected status "${status}" to be valid`);
      }
    });

    it('rejects invalid booking status enum values', () => {
      const booking = new Booking({ ...baseBooking(), status: 'dispatched' });
      const err = booking.validateSync();
      assert.ok(err);
      assert.ok(err.errors.status);
    });

    it('requires customer, tailor, dressType, date, timeSlot, and amount', () => {
      const booking = new Booking({});
      const err = booking.validateSync();
      assert.ok(err);
      for (const field of ['customer', 'tailor', 'dressType', 'date', 'timeSlot', 'amount']) {
        assert.ok(err.errors[field], `Expected required validation error on "${field}"`);
      }
    });

    it('caps online advance and remaining balance when booking amount < 500 (never negative)', () => {
      const advance300 = computeOnlineAdvance(300, undefined);
      assert.equal(advance300, 300);
      assert.equal(getRemainingAmount({ amount: 300, baseAmountPaid: advance300 }), 0);

      // Even if baseAmountPaid exceeds amount, remaining balance stays >= 0
      assert.equal(getRemainingAmount({ amount: 250, baseAmountPaid: 500 }), 0);
      assert.equal(getRemainingAmount({ amount: 0, baseAmountPaid: 0 }), 0);
      assert.equal(computeOnlineAdvance(400, -100), 0);
    });

    it('calculates remaining balance accurately when amount > 500 and partial advance paid', () => {
      const advance = computeOnlineAdvance(1200, undefined);
      assert.equal(advance, 500);
      assert.equal(getRemainingAmount({ amount: 1200, baseAmountPaid: advance }), 700);
    });
  });

  describe('User Mongoose Schema Validation', () => {
    const baseUser = () => ({
      name: 'Customer One',
      email: 'customer.one@example.com',
      password: 'hashed-value-len6',
      role: 'customer',
    });

    it('accepts savedTailors ObjectIds and defaults preferences.whatsappUpdates to true', () => {
      const tailorId = new mongoose.Types.ObjectId();
      const user = new User({ ...baseUser(), savedTailors: [tailorId] });
      assert.equal(user.validateSync(), undefined);
      assert.equal(user.savedTailors.length, 1);
      assert.equal(String(user.savedTailors[0]), String(tailorId));
      assert.equal(user.preferences.whatsappUpdates, true);
      assert.equal(user.preferences.emailNotifications, true);
    });

    it('accepts savedMeasurements subdocuments with label, type, notes, and values', () => {
      const user = new User({
        ...baseUser(),
        savedMeasurements: [
          {
            label: 'Formal Blazer',
            type: 'Upper Body',
            notes: 'Slim fit',
            values: { chest: '40', shoulder: '17.5' },
          },
        ],
      });
      assert.equal(user.validateSync(), undefined);
      assert.equal(user.savedMeasurements[0].label, 'Formal Blazer');
      assert.equal(user.savedMeasurements[0].values.chest, '40');
      assert.ok(user.savedMeasurements[0].updatedAt instanceof Date);
    });

    it('validates role enum ("customer", "tailor", "admin") and rejects unknown roles', () => {
      for (const role of ['customer', 'tailor', 'admin']) {
        const u = new User({ ...baseUser(), role });
        assert.equal(u.validateSync(), undefined);
      }

      const invalid = new User({ ...baseUser(), role: 'moderator' });
      const err = invalid.validateSync();
      assert.ok(err);
      assert.ok(err.errors.role);
    });

    it('requires role on User schema while signup helper defaults omitted role to "customer"', () => {
      const missingRole = new User({
        name: 'No Role',
        email: 'norole@example.com',
        password: 'hashed-value-len6',
      });
      const err = missingRole.validateSync();
      assert.ok(err);
      assert.ok(err.errors.role);

      // Mirrors authController.sendSignupOTP safeRole logic
      const resolveSafeRole = (r) => (r && ['customer', 'tailor'].includes(r) ? r : 'customer');
      assert.equal(resolveSafeRole(undefined), 'customer');
      assert.equal(resolveSafeRole('tailor'), 'tailor');
    });
  });

  describe('Date Range Boundaries & Slot Filtering', () => {
    it('computes exact UTC day boundaries for YYYY-MM-DD strings', () => {
      const range = getDayRange('2026-07-04');
      assert.ok(range);
      assert.equal(range.start.toISOString(), '2026-07-04T00:00:00.000Z');
      assert.equal(range.end.toISOString(), '2026-07-04T23:59:59.999Z');
    });

    it('handles whitespace-padded ISO dates and timestamp inputs', () => {
      const padded = getDayRange('  2026-07-04  ');
      assert.equal(padded.start.toISOString(), '2026-07-04T00:00:00.000Z');
      assert.equal(padded.end.toISOString(), '2026-07-04T23:59:59.999Z');

      const tsRange = getDayRange('2026-07-04T18:30:00.000Z');
      assert.ok(tsRange);
      assert.equal(tsRange.start.getHours(), 0);
      assert.equal(tsRange.start.getMinutes(), 0);
      assert.equal(tsRange.end.getHours(), 23);
      assert.equal(tsRange.end.getMilliseconds(), 999);
    });

    it('returns null for empty, null, or invalid date strings', () => {
      assert.equal(getDayRange(''), null);
      assert.equal(getDayRange(null), null);
      assert.equal(getDayRange('invalid-date'), null);
    });

    it('returns all 7 default slots when booked list is empty', () => {
      const { bookedTimes, availableSlots } = filterAvailableSlots([]);
      assert.deepEqual(bookedTimes, []);
      assert.equal(availableSlots.length, 7);
      assert.deepEqual(availableSlots, DEFAULT_SLOTS);
    });

    it('returns empty availableSlots when all 7 slots are actively booked', () => {
      const allBooked = DEFAULT_SLOTS.map((timeSlot) => ({ timeSlot, status: 'confirmed' }));
      const { bookedTimes, availableSlots } = filterAvailableSlots(allBooked);
      assert.equal(bookedTimes.length, 7);
      assert.deepEqual(availableSlots, []);
    });

    it('ignores cancelled, completed, and handed_over bookings when filtering slots', () => {
      const bookings = [
        { timeSlot: '9:00 AM - 10:00 AM', status: 'cancelled' },
        { timeSlot: '10:00 AM - 11:00 AM', status: 'completed' },
        { timeSlot: '11:00 AM - 12:00 PM', status: 'handed_over' },
        { timeSlot: '2:00 PM - 3:00 PM', status: 'in-progress' },
      ];
      const { bookedTimes, availableSlots } = filterAvailableSlots(bookings);
      assert.deepEqual(bookedTimes, ['2:00 PM - 3:00 PM']);
      assert.equal(availableSlots.length, 6);
      assert.equal(availableSlots.includes('2:00 PM - 3:00 PM'), false);
    });

    it('trims slot whitespace and preserves exact case sensitivity for canonical slot matching', () => {
      const bookings = [
        { timeSlot: '  9:00 AM - 10:00 AM  ', status: 'confirmed' },
        { timeSlot: '10:00 am - 11:00 am', status: 'confirmed' }, // lowercase am does not match canonical uppercase AM
      ];
      const { availableSlots } = filterAvailableSlots(bookings);
      assert.equal(availableSlots.includes('9:00 AM - 10:00 AM'), false);
      assert.equal(availableSlots.includes('10:00 AM - 11:00 AM'), true);
    });

    it('deduplicates repeated active bookings for the same time slot', () => {
      const bookings = [
        { timeSlot: '4:00 PM - 5:00 PM', status: 'pending' },
        { timeSlot: '4:00 PM - 5:00 PM', status: 'confirmed' },
      ];
      const { bookedTimes, availableSlots } = filterAvailableSlots(bookings);
      assert.deepEqual(bookedTimes, ['4:00 PM - 5:00 PM']);
      assert.equal(availableSlots.length, 6);
    });
  });
});
