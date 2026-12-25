const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_SLOTS,
  DEFAULT_COMMISSION_RATE,
  DEFAULT_REGISTRATION_FEE,
  INACTIVE_SLOT_STATUSES,
  escapeRegex,
} = require('../../utils/constants');
const { ensureBookingParticipant } = require('../../utils/bookingAuth');
const { wrapEmailHtml } = require('../../utils/mailer');

function mockRes() {
  return {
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
}

test('constants expose canonical values', () => {
  assert.equal(Array.isArray(DEFAULT_SLOTS), true);
  assert.equal(DEFAULT_SLOTS.length, 7);
  assert.equal(DEFAULT_COMMISSION_RATE, 0.07);
  assert.equal(DEFAULT_REGISTRATION_FEE, 199);
  assert.deepEqual(INACTIVE_SLOT_STATUSES, ['cancelled', 'completed', 'handed_over']);
});

test('escapeRegex escapes regex metacharacters safely', () => {
  const raw = 'a.b*c+d?e^f$g(h)[i]{j}|k\\l';
  const re = new RegExp(`^${escapeRegex(raw)}$`);
  assert.equal(re.test(raw), true);
  assert.equal(re.test('axbxcxd'), false);
});

test('escapeRegex handles empty and non-string inputs', () => {
  assert.equal(escapeRegex(''), '');
  assert.equal(escapeRegex(null), '');
  assert.equal(escapeRegex(undefined), '');
});

const TailorProfile = require('../../models/TailorProfile');

test('ensureBookingParticipant allows admin, matching customer, and denies unrelated user', async () => {
  const originalFindById = TailorProfile.findById;
  TailorProfile.findById = () => ({ select: async () => null });
  try {
    const booking = {
      customer: { _id: 'cust1', toString: () => 'cust1' },
      tailor: { _id: 'tailor1', toString: () => 'tailor1' },
    };

    const adminRes = mockRes();
    assert.equal(await ensureBookingParticipant(booking, { _id: 'admin1', role: 'admin' }, adminRes), true);

    const custRes = mockRes();
    assert.equal(await ensureBookingParticipant(booking, { _id: 'cust1', role: 'customer' }, custRes), true);

    const strangerRes = mockRes();
    assert.equal(await ensureBookingParticipant(booking, { _id: 'other', role: 'customer' }, strangerRes), false);
    assert.equal(strangerRes.statusCode, 403);
  } finally {
    TailorProfile.findById = originalFindById;
  }
});

test('wrapEmailHtml produces branded HTML email container', () => {
  const html = wrapEmailHtml({
    heading: 'Booking Confirmed',
    bodyHtml: '<p>Your slot is confirmed.</p>',
    footerNote: 'Thank you',
  });
  assert.equal(html.includes('Booking Confirmed') || html.includes('cid:logo'), true);
  assert.equal(html.includes('Your slot is confirmed.'), true);
  assert.equal(html.includes('Thank you'), true);
});
