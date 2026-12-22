const mongoose = require('mongoose');

const platformSettingSchema = new mongoose.Schema({
  platformName: { type: String, default: 'Tailor Arena' },
  tagline: { type: String, default: 'Precision · Style · Stitching' },
  commissionRate: { type: Number, default: 7 },
  registrationFee: { type: Number, default: 199 },
  supportEmail: { type: String, default: 'hello@tailorarena.in' },
  supportPhone: { type: String, default: '+91 98200 00000' },
  maintenanceMode: { type: Boolean, default: false },
  autoApproveVerified: { type: Boolean, default: false },
  freemiumTailorDays: { type: Number, default: 14 },
  freemiumCustomerDays: { type: Number, default: 7 },
  bookingServiceCharge: { type: Number, default: 5 },
  premiumBookingAddon: { type: Number, default: 49 },
  payoutCycleDays: { type: Number, default: 7 },
  requireGovtId: { type: Boolean, default: true },
  requireShopPhoto: { type: Boolean, default: true },
  requireMachinePhoto: { type: Boolean, default: true },
  autoFlagChargebacks: { type: Boolean, default: true },
  mandatoryCustomerOtp: { type: Boolean, default: true },
  notifications: {
    newTailors: { type: Boolean, default: true },
    newCustomers: { type: Boolean, default: false },
    verifications: { type: Boolean, default: true },
    paymentFailures: { type: Boolean, default: true },
    suspiciousActivity: { type: Boolean, default: true },
    changeRequests: { type: Boolean, default: true }
  }
}, { timestamps: true });

module.exports = mongoose.model('PlatformSetting', platformSettingSchema);
