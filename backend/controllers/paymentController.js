const Razorpay = require('razorpay');
const crypto = require('crypto');
const axios = require('axios');
const Booking = require('../models/Booking');
const TailorProfile = require('../models/TailorProfile');
const PlatformSetting = require('../models/PlatformSetting');
const { DEFAULT_COMMISSION_RATE } = require('../utils/constants');
const { ensureBookingParticipant } = require('../utils/bookingAuth');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const isProduction = process.env.NODE_ENV === 'production';

// PhonePe Config
const MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID;
const SALT_KEY = process.env.PHONEPE_SALT_KEY;
const SALT_INDEX = process.env.PHONEPE_SALT_INDEX;
const PHONEPE_API_URL = process.env.PHONEPE_API_URL;

let razorpay;
try {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret'
  });
} catch (err) {
  console.error('Razorpay initialization failed:', err.message);
}

const getCommissionRate = async () => {
  const settings = await PlatformSetting.findOne().select('commissionRate').lean();
  if (settings && Number.isFinite(settings.commissionRate)) {
    return settings.commissionRate / 100;
  }
  return DEFAULT_COMMISSION_RATE;
};

const isBookingCustomerOrAdmin = (booking, user, res) => {
  if (user?.role === 'admin') return true;
  const userId = (user?._id || user?.id)?.toString();
  const customerId = (booking.customer?._id || booking.customer)?.toString();
  if (!userId || customerId !== userId) {
    res.status(403).json({ message: 'Not authorized' });
    return false;
  }
  return true;
};

const isProfileOwnerOrAdmin = (profile, user, res) => {
  if (user?.role === 'admin') return true;
  const userId = (user?._id || user?.id)?.toString();
  const ownerId = (profile.user?._id || profile.user)?.toString();
  if (!userId || ownerId !== userId) {
    res.status(403).json({ message: 'Not authorized' });
    return false;
  }
  return true;
};

const verifyRazorpaySig = ({ orderId, paymentId, signature, mockPrefix }) => {
  if (!isProduction && orderId.startsWith(mockPrefix)) {
    return { ok: true };
  }
  if (!paymentId || !signature || !process.env.RAZORPAY_KEY_SECRET) {
    return { ok: false, status: 400, message: 'Missing payment verification details' };
  }
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature !== signature) {
    return { ok: false, status: 400, message: 'Invalid signature' };
  }
  return { ok: true };
};

const createRazorpayOrderOrMock = async ({ amountInPaise, receipt, notes, mockPrefix, doc, errorMessage, res }) => {
  const options = {
    amount: amountInPaise,
    currency: 'INR',
    receipt,
    notes
  };

  try {
    const order = await razorpay.orders.create(options);
    doc.razorpayOrderId = order.id;
    await doc.save();

    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency
    });
  } catch (rzpError) {
    console.error('Razorpay Order Error:', rzpError.message);
    if (isProduction) {
      return res.status(502).json({ message: errorMessage });
    }
    const mockOrder = {
      id: `${mockPrefix}${Date.now()}`,
      amount: amountInPaise,
      currency: 'INR'
    };
    doc.razorpayOrderId = mockOrder.id;
    await doc.save();
    return res.json({
      orderId: mockOrder.id,
      amount: mockOrder.amount,
      currency: mockOrder.currency,
      isMock: true
    });
  }
};

const settleBookingPayment = async (booking, paymentMethod = 'online') => {
  const alreadyPaid = booking.paymentStatus === 'paid';
  const commissionRate = await getCommissionRate();
  const platformFee = booking.amount * commissionRate;
  const tailorShare = booking.amount - platformFee;

  booking.paymentStatus = 'paid';
  booking.status = 'confirmed';
  booking.paymentMethod = paymentMethod;
  await booking.save();

  if (!alreadyPaid) {
    const tailor = await TailorProfile.findById(booking.tailor);
    if (tailor) {
      tailor.earnings = (tailor.earnings || 0) + tailorShare;
      await tailor.save();
    }
  }

  return { platformFee, tailorShare };
};

const verifyPhonePeSignature = (req) => {
  if (!SALT_KEY) return true;
  const xVerify = req.headers['x-verify'];
  if (!xVerify || typeof xVerify !== 'string') return false;

  const [receivedHash, receivedIndex] = xVerify.split('###');
  if (SALT_INDEX && receivedIndex !== String(SALT_INDEX)) {
    return false;
  }

  const payload = typeof req.body?.response === 'string'
    ? req.body.response
    : JSON.stringify(req.body || {});
  const expectedHash = crypto
    .createHash('sha256')
    .update(payload + SALT_KEY)
    .digest('hex');

  return receivedHash === expectedHash;
};

// PhonePe Payment Initiation
exports.initiatePhonePePayment = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (!isBookingCustomerOrAdmin(booking, req.user, res)) return;

    const transactionId = `MT${Date.now()}`;
    const amount = booking.amount * 100; // In paise

    const payload = {
      merchantId: MERCHANT_ID,
      merchantTransactionId: transactionId,
      merchantUserId: booking.customer.toString(),
      amount,
      redirectUrl: `${BACKEND_URL}/api/payments/phonepe-callback?bookingId=${bookingId}`,
      redirectMode: 'POST',
      paymentInstrument: {
        type: 'PAY_PAGE'
      }
    };

    const buffer = Buffer.from(JSON.stringify(payload));
    const base64Payload = buffer.toString('base64');
    const stringToHash = base64Payload + '/pg/v1/pay' + SALT_KEY;
    const sha256 = crypto.createHash('sha256').update(stringToHash).digest('hex');
    const checksum = sha256 + '###' + SALT_INDEX;

    const options = {
      method: 'POST',
      url: PHONEPE_API_URL,
      headers: {
        accept: 'application/json',
        'Content-Type': 'application/json',
        'X-VERIFY': checksum
      },
      data: {
        request: base64Payload
      }
    };

    const response = await axios.request(options);

    booking.phonepeTransactionId = transactionId;
    await booking.save();

    res.json({
      success: true,
      url: response.data.data.instrumentResponse.redirectInfo.url
    });
  } catch (error) {
    console.error('PhonePe error:', error.response ? error.response.data : error.message);
    res.status(500).json({ message: 'Error initiating PhonePe payment' });
  }
};

// PhonePe Callback
exports.phonepeCallback = async (req, res) => {
  try {
    if (!verifyPhonePeSignature(req)) {
      return res.status(400).json({ message: 'Invalid PhonePe X-VERIFY checksum', success: false });
    }

    const { bookingId } = req.query;
    let code = req.body?.code;

    if (typeof req.body?.response === 'string') {
      try {
        const decoded = JSON.parse(Buffer.from(req.body.response, 'base64').toString('utf8'));
        code = decoded.code || code;
      } catch (e) {
        return res.status(400).json({ message: 'Invalid PhonePe response payload', success: false });
      }
    }

    if (code === 'PAYMENT_SUCCESS') {
      const booking = await Booking.findById(bookingId);
      if (booking) {
        await settleBookingPayment(booking, 'online');
        return res.redirect(`${FRONTEND_URL}/success/${bookingId}`);
      }
    }

    res.redirect(`${FRONTEND_URL}/customer`);
  } catch (error) {
    console.error('PhonePe callback error:', error);
    res.redirect(`${FRONTEND_URL}/payment-failure`);
  }
};

// Create Order for Booking
exports.createOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (!isBookingCustomerOrAdmin(booking, req.user, res)) return;

    await createRazorpayOrderOrMock({
      amountInPaise: booking.amount * 100,
      receipt: `receipt_${bookingId}`,
      notes: { bookingId, type: 'booking_payment' },
      mockPrefix: 'mock_order_',
      doc: booking,
      errorMessage: 'Payment gateway error creating order',
      res
    });
  } catch (error) {
    console.error('Error in createOrder:', error);
    res.status(500).json({ message: 'Error creating payment order' });
  }
};

// Verify Payment for Booking
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    if (!razorpay_order_id || !bookingId) {
      return res.status(400).json({ message: 'razorpay_order_id and bookingId are required', success: false });
    }

    const sigCheck = verifyRazorpaySig({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      mockPrefix: 'mock_order_'
    });
    if (!sigCheck.ok) {
      return res.status(sigCheck.status).json({ message: sigCheck.message, success: false });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (!isBookingCustomerOrAdmin(booking, req.user, res)) return;

    const { platformFee, tailorShare } = await settleBookingPayment(booking, 'online');

    res.json({
      message: 'Payment verified successfully',
      success: true,
      commission: platformFee,
      tailorShare
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Create Order for Tailor Registration
exports.createRegistrationOrder = async (req, res) => {
  try {
    const { profileId } = req.body;
    const profile = await TailorProfile.findById(profileId);

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    if (!isProfileOwnerOrAdmin(profile, req.user, res)) return;

    await createRazorpayOrderOrMock({
      amountInPaise: profile.registrationFee * 100,
      receipt: `reg_${profileId}`,
      notes: { profileId, type: 'registration_fee' },
      mockPrefix: 'mock_reg_',
      doc: profile,
      errorMessage: 'Payment gateway error creating registration order',
      res
    });
  } catch (error) {
    console.error('Error creating registration order:', error);
    res.status(500).json({ message: 'Error creating registration order' });
  }
};

// Verify Registration Payment
exports.verifyRegistrationPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, profileId } = req.body;

    if (!razorpay_order_id || !profileId) {
      return res.status(400).json({ message: 'razorpay_order_id and profileId are required', success: false });
    }

    const sigCheck = verifyRazorpaySig({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      mockPrefix: 'mock_reg_'
    });
    if (!sigCheck.ok) {
      return res.status(sigCheck.status).json({ message: sigCheck.message, success: false });
    }

    const profile = await TailorProfile.findById(profileId);
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    if (!isProfileOwnerOrAdmin(profile, req.user, res)) return;

    profile.paid = true;
    profile.paymentStatus = 'paid';
    profile.payLater = false;
    await profile.save();

    res.json({ message: 'Registration fee paid successfully', success: true });
  } catch (error) {
    console.error('Error verifying registration payment:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Generic process payment for mock/cash
exports.processPayment = async (req, res) => {
  try {
    const { bookingId, paymentMethod } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (!isBookingCustomerOrAdmin(booking, req.user, res)) return;

    booking.paymentStatus = paymentMethod === 'cash' ? 'pending' : 'paid';
    booking.paymentMethod = paymentMethod;
    booking.status = 'confirmed';
    await booking.save();

    res.json({
      message: 'Payment processed successfully',
      booking
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPaymentStatus = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId).populate({
      path: 'tailor',
      select: 'user'
    });
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (!(await ensureBookingParticipant(booking, req.user, res))) return;

    res.json({
      paymentStatus: booking.paymentStatus,
      amount: booking.amount,
      paymentMethod: booking.paymentMethod
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
