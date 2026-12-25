const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderId: {
    type: String,
    unique: true,
    sparse: true
  },
  tailor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'TailorProfile',
    required: true
  },
  dressType: { type: String, required: true },
  workType: {
    type: String,
    enum: ['stitching', 'alteration'],
    default: 'stitching'
  },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'acknowledged', 'confirmed', 'completed', 'cancelled', 'hold', 'in-progress', 'delayed', 'handed_over'],
    default: 'confirmed'
  },
  onlinePaymentStatus: {
    type: String,
    enum: ['none', 'pending', 'approved', 'rejected'],
    default: 'none'
  },
    paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'pay_later'],
    default: 'pending'
  },
  amount: { type: Number, required: true },
  baseAmountPaid: { type: Number, default: 0 },
  cashRequestStatus: {
    type: String,
    enum: ['none', 'pending', 'approved', 'rejected'],
    default: 'none'
  },
  delayCount: { type: Number, default: 0 },
  delayReason: { type: String },
  expectedHandoverDate: { type: Date },
  razorpayOrderId: { type: String },
  phonepeTransactionId: { type: String },
  paymentMethod: {
    type: String,
    enum: ['gpay', 'phonepe', 'credit_card', 'debit_card', 'cash', 'online', 'upi', 'netbanking', 'wallet']
  },
  notes: { type: String },
  designImg: { type: String },
  priority: { 
    type: String, 
    enum: ['Normal', 'High', 'VIP'],
    default: 'Normal' 
  },
  measurements: [{
    label: String,
    v: String
  }],
  chat: [{
    from: { type: String, enum: ['tailor', 'customer'] },
    text: String,
    image: String,
    time: String
  }]
}, { timestamps: true });

bookingSchema.index({ tailor: 1, date: 1, status: 1 });
bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ tailor: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);


