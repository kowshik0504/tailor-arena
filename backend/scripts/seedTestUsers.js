require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const TailorProfile = require('../models/TailorProfile');

const seedTestUsers = async ({ manageConnection = false } = {}) => {
  const tailorEmail = (process.env.TEST_TAILOR_EMAIL || '').trim().toLowerCase();
  const tailorPassword = process.env.TEST_TAILOR_PASSWORD || '';
  const customerEmail = (process.env.TEST_CUSTOMER_EMAIL || '').trim().toLowerCase();
  const customerPassword = process.env.TEST_CUSTOMER_PASSWORD || '';

  if (!tailorEmail || !tailorPassword || !customerEmail || !customerPassword) {
    if (manageConnection) {
      console.error(
        'Missing TEST_TAILOR_EMAIL, TEST_TAILOR_PASSWORD, TEST_CUSTOMER_EMAIL, or TEST_CUSTOMER_PASSWORD in backend/.env'
      );
      process.exit(1);
    }
    return;
  }

  if (manageConnection) {
    await connectDB();
  }

  let tailorUser = await User.findOne({ email: tailorEmail });
  if (!tailorUser) {
    tailorUser = await User.create({
      name: 'Test Tailor',
      email: tailorEmail,
      password: tailorPassword,
      role: 'tailor',
      phone: '9000000001',
      isProfileComplete: true,
    });
    console.log(`Created tailor test account: ${tailorEmail}`);
  } else {
    tailorUser.role = 'tailor';
    tailorUser.password = tailorPassword;
    tailorUser.isProfileComplete = true;
    await tailorUser.save();
    console.log(`Updated tailor test account: ${tailorEmail}`);
  }

  let tailorProfile = await TailorProfile.findOne({ user: tailorUser._id });
  if (!tailorProfile) {
    tailorProfile = await TailorProfile.create({
      user: tailorUser._id,
      shopId: 'TATEST01',
      shopName: 'Tailor Arena Test Atelier',
      workType: 'shop',
      setupType: 'shop',
      phone: '9000000001',
      registrationFee: 199,
      paid: true,
      paymentStatus: 'paid',
      payLater: false,
      status: 'approved',
      isVerified: true,
      isAadharVerified: true,
      isPaused: false,
      address: {
        house: '10',
        street: 'Atelier Lane',
        area: 'Central',
        city: 'Chennai',
        pincode: '600001',
      },
      rates: [
        { dressType: 'Blouse', stitchingCost: 850, alterationRate: 250 },
        { dressType: 'Kurti', stitchingCost: 700, alterationRate: 200 },
        { dressType: 'Suit', stitchingCost: 2200, alterationRate: 450 },
      ],
      location: { type: 'Point', coordinates: [80.2707, 13.0827] },
    });
    console.log(`Created approved TailorProfile: ${tailorProfile.shopName}`);
  } else {
    tailorProfile.status = 'approved';
    tailorProfile.isVerified = true;
    tailorProfile.paid = true;
    tailorProfile.paymentStatus = 'paid';
    tailorProfile.isPaused = false;
    await tailorProfile.save();
    console.log(`Updated approved TailorProfile: ${tailorProfile.shopName}`);
  }

  let customerUser = await User.findOne({ email: customerEmail });
  if (!customerUser) {
    customerUser = await User.create({
      name: 'Test Customer',
      email: customerEmail,
      password: customerPassword,
      role: 'customer',
      phone: '9000000002',
      isProfileComplete: true,
    });
    console.log(`Created customer test account: ${customerEmail}`);
  } else {
    customerUser.role = 'customer';
    customerUser.password = customerPassword;
    customerUser.isProfileComplete = true;
    await customerUser.save();
    console.log(`Updated customer test account: ${customerEmail}`);
  }

  if (manageConnection) {
    await mongoose.connection.close();
  }
  console.log('Test account seeding complete.');
};

module.exports = { seedTestUsers };

if (require.main === module) {
  seedTestUsers({ manageConnection: true }).catch(async (err) => {
    console.error('Seed failed:', err);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  });
}
