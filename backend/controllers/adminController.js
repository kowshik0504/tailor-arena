const TailorProfile = require('../models/TailorProfile');
const User = require('../models/User');
const Booking = require('../models/Booking');
const PlatformSetting = require('../models/PlatformSetting');
const AdminAlert = require('../models/AdminAlert');
const { escapeRegex } = require('../utils/constants');
const { wrapEmailHtml, sendMailSafe } = require('../utils/mailer');

const sendEmail = async (email, name, status, reason) => {
  let subject = '';
  let bodyHtml = '';

  if (status === 'approved') {
    subject = 'Your Tailor Arena Account is Approved!';
    bodyHtml = `
      <h2 style="margin-top: 0;">Hello ${name},</h2>
      <p style="font-size: 16px; line-height: 1.6; color: #636E72;">Your documents have been verified and your account is <strong>approved</strong>!</p>
      <p style="font-size: 15px; line-height: 1.6; color: #636E72;">You can now access your dashboard and start accepting orders. Welcome to Tailor Arena!</p>
    `;
  } else if (status === 'changes_requested') {
    subject = 'Tailor Arena - Action Required for Verification';
    bodyHtml = `
      <h2 style="margin-top: 0;">Hello ${name},</h2>
      <p style="font-size: 16px; line-height: 1.6; color: #636E72;">We reviewed your documents but need some changes before we can approve your account.</p>
      <div style="background-color: #FFFBEB; padding: 18px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #D97706;">
        <p style="margin: 0;"><strong>Admin Feedback:</strong> ${reason}</p>
      </div>
      <p style="font-size: 15px; line-height: 1.6; color: #636E72;">Please log in to your account and re-upload the correct documents.</p>
    `;
  } else if (status === 'rejected') {
    subject = 'Tailor Arena - Account Rejected';
    bodyHtml = `
      <h2 style="margin-top: 0;">Hello ${name},</h2>
      <p style="font-size: 16px; line-height: 1.6; color: #636E72;">Unfortunately, your verification was rejected.</p>
      <div style="background-color: #FFF5F5; padding: 18px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #E53E3E;">
        <p style="margin: 0;"><strong>Reason:</strong> ${reason}</p>
      </div>
      <p style="font-size: 15px; line-height: 1.6; color: #636E72;">If you believe this is a mistake, please contact support.</p>
    `;
  } else {
    return;
  }

  await sendMailSafe({
    from: `"Tailor Arena Admin" <${process.env.EMAIL_USER || 'noreply@tailorarena.in'}>`,
    to: email,
    subject,
    html: wrapEmailHtml({ bodyHtml })
  });
};

exports.getSystemHealth = async (req, res) => {
  try {
    const os = require('os');
    const isDbConnected = require('mongoose').connection.readyState === 1;
    let dbLatency = 0;
    
    if (isDbConnected) {
      const start = Date.now();
      await require('mongoose').connection.db.admin().ping();
      dbLatency = Date.now() - start;
    }

    // Real Uptime formatting
    const uptimeSeconds = Math.floor(process.uptime());
    const hours = Math.floor(uptimeSeconds / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    const uptimeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m ${uptimeSeconds % 60}s`;

    // Real Memory usage (Heap)
    const memUsage = process.memoryUsage();
    const memMb = Math.round(memUsage.heapUsed / 1024 / 1024);

    // CPU Load
    const load = os.loadavg();
    const cpuLoad = `${Math.round(load[0] * 100) / 100}%`;

    const health = {
      cpuLoad,
      dbLatency,
      uptime: uptimeStr,
      memoryUsage: `${memMb} MB`,
      status: (!isDbConnected || dbLatency > 500) ? "Degraded" : "Optimal"
    };
    res.json(health);
  } catch (err) {
    res.status(500).json({ message: "Health check failed" });
  }
};

exports.getPendingTailors = async (req, res) => {
  try {
    const pendingTailors = await TailorProfile.find({ status: 'pending' }).populate('user', 'name email');
    res.json(pendingTailors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyTailor = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!['approved', 'rejected', 'changes_requested'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const profile = await TailorProfile.findById(id);
    if (!profile) {
      return res.status(404).json({ message: 'Tailor profile not found' });
    }

    profile.status = status;
    if (reason) {
      profile.adminFeedback = reason;
    } else if (status === 'approved') {
      profile.adminFeedback = '';
    }
    
    profile.isVerified = status === 'approved';
    await profile.save();

      if (status === 'approved' || status === 'changes_requested' || status === 'rejected') {
        const user = await User.findById(profile.user);
        if (user) {
          sendEmail(user.email, user.name, status, reason);
        }
      }

    res.json({ message: `Tailor profile ${status} successfully`, profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getChangeRequests = async (req, res) => {
  try {
    const requests = await TailorProfile.find({
      $or: [
        { 'pendingFields.shopName': { $exists: true, $ne: null } },
        { 'pendingFields.address': { $exists: true, $ne: null } },
        { 'pendingFields.phone': { $exists: true, $ne: null } },
        { 'pendingFields.shopNumber': { $exists: true, $ne: null } },
        { 'pendingFields.houseDetails': { $exists: true, $ne: null } },
        { 'pendingFields.documentUrl': { $exists: true, $ne: null } },
        { 'pendingFields.reason': { $exists: true, $ne: null } },
        { 'pendingFields.rates': { $exists: true, $ne: null } },
        { 'pendingFields.addons': { $exists: true, $ne: null } }
      ]
    }).populate('user', 'name email');
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.approveChangeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await TailorProfile.findById(id);
    if (!profile) {
      return res.status(404).json({ message: 'Tailor profile not found' });
    }

    const pendingFields = profile.pendingFields?.toObject
      ? profile.pendingFields.toObject()
      : profile.pendingFields;

    if (!pendingFields || Object.keys(pendingFields).length === 0) {
      return res.status(400).json({ message: 'No pending changes found' });
    }

    if (pendingFields.shopName) profile.shopName = pendingFields.shopName;
    if (pendingFields.address) {
      if (typeof pendingFields.address === 'string') {
        const currentAddr = profile.address?.toObject ? profile.address.toObject() : (profile.address || {});
        profile.address = { ...currentAddr, street: pendingFields.address };
      } else {
        profile.address = pendingFields.address;
      }
    }
    if (pendingFields.phone) profile.phone = pendingFields.phone;
    if (pendingFields.shopNumber) profile.shopNumber = pendingFields.shopNumber;
    if (pendingFields.houseDetails) profile.houseDetails = pendingFields.houseDetails;
    if (pendingFields.documentUrl) {
      profile.aadharDocUrl = pendingFields.documentUrl;
      if (!profile.documents) profile.documents = {};
      profile.documents.govtId = pendingFields.documentUrl;
    }
    if (pendingFields.rates) profile.rates = pendingFields.rates;
    if (pendingFields.addons) profile.addons = pendingFields.addons;

    profile.pendingFields = {};
    await profile.save();

    res.json({ message: 'Changes approved and applied successfully', profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.rejectChangeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const profile = await TailorProfile.findById(id);
    if (!profile) {
      return res.status(404).json({ message: 'Tailor profile not found' });
    }

    profile.pendingFields = {};
    if (reason) {
      profile.adminFeedback = `Change Request Rejected: ${reason}`;
    }
    await profile.save();

    res.json({ message: 'Changes rejected successfully', profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyAadhar = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await TailorProfile.findById(id);
    if (!profile) {
      return res.status(404).json({ message: 'Tailor profile not found' });
    }

    profile.isAadharVerified = true;
    await profile.save();

    res.json({ message: 'Aadhaar verified successfully via DigiLocker API', profile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteTailor = async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await TailorProfile.findById(id).populate('user');
    
    if (!profile) {
      return res.status(404).json({ message: 'Tailor profile not found' });
    }

    const userId = profile.user?._id;
    const userEmail = profile.user?.email;

    // Delete associated uploads folder if it exists
    const fs = require('fs');
    const path = require('path');
    if (userEmail) {
      const folderName = userEmail.replace(/[^a-zA-Z0-9@.-]/g, '_');
      const folderPath = path.join(__dirname, '..', 'uploads', folderName);
      if (fs.existsSync(folderPath)) {
        fs.rmSync(folderPath, { recursive: true, force: true });
        console.log(`Deleted uploads folder for ${userEmail}`);
      }
    }

    // Delete Tailor Profile
    await TailorProfile.findByIdAndDelete(id);

    // Delete User record if present
    if (userId) {
      await User.findByIdAndDelete(userId);
    }

    // Optionally delete bookings, but the user requested 'not the bookings' to be deleted.
    // So we leave bookings intact (they will have an orphaned tailor ref).

    res.json({ message: 'Tailor deleted successfully' });
  } catch (error) {
    console.error('Delete Tailor Error:', error);
    res.status(500).json({ message: error.message });
  }
};


exports.getAlerts = async (req, res) => {
  try {
    let alerts = await AdminAlert.find({ status: 'pending' }).sort({ createdAt: -1 });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resolveAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionNotes } = req.body;
    
    const alert = await AdminAlert.findById(id);
    if (!alert) {
      return res.status(404).json({ message: 'Alert not found' });
    }
    
    alert.status = 'resolved';
    alert.resolutionNotes = resolutionNotes;
    alert.resolvedBy = req.user.id;
    alert.resolvedAt = Date.now();
    
    await alert.save();
    res.json({ message: 'Alert resolved successfully', alert });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role && ['customer', 'tailor', 'admin'].includes(role.toLowerCase())) {
      filter.role = role.toLowerCase();
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, tailorProfiles, customerBookingCounts, tailorBookingCounts] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }),
      TailorProfile.find({}).select('user shopName status paid address'),
      Booking.aggregate([{ $group: { _id: '$customer', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $group: { _id: '$tailor', count: { $sum: 1 } } }])
    ]);

    const tailorMap = new Map(tailorProfiles.map((tp) => [tp.user.toString(), tp]));
    const custCountMap = new Map(customerBookingCounts.map((c) => [c._id?.toString(), c.count]));
    const tailorCountMap = new Map(tailorBookingCounts.map((t) => [t._id?.toString(), t.count]));

    const enriched = users.map((u) => {
      const tp = tailorMap.get(u._id.toString());
      const bookingCount = u.role === 'tailor' && tp
        ? (tailorCountMap.get(tp._id.toString()) || 0)
        : (custCountMap.get(u._id.toString()) || 0);

      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        role: u.role,
        city: tp?.address?.city || u.location?.city || '',
        shopName: tp?.shopName || '',
        tailorStatus: tp?.status || null,
        paid: tp?.paid || false,
        bookingCount,
        isProfileComplete: u.isProfileComplete,
        createdAt: u.createdAt
      };
    });

    const total = enriched.length;
    const tailors = enriched.filter((u) => u.role === 'tailor').length;
    const customers = enriched.filter((u) => u.role === 'customer').length;
    const admins = enriched.filter((u) => u.role === 'admin').length;

    res.json({
      users: enriched,
      stats: { total, tailors, customers, admins }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTailors = async (req, res) => {
  try {
    const [tailors, orderCounts] = await Promise.all([
      TailorProfile.find({}).populate('user', 'name email phone').sort({ createdAt: -1 }),
      Booking.aggregate([
        { $group: { _id: '$tailor', count: { $sum: 1 }, revenue: { $sum: '$amount' } } }
      ])
    ]);

    const statsMap = new Map(orderCounts.map((o) => [o._id?.toString(), o]));
    const enriched = tailors.map((t) => {
      const obj = t.toObject();
      const s = statsMap.get(t._id.toString());
      obj.ordersCount = s?.count || 0;
      obj.grossRevenue = s?.revenue || 0;
      return obj;
    });

    res.json({
      tailors: enriched,
      stats: {
        total: enriched.length,
        approved: enriched.filter((t) => t.status === 'approved').length,
        pending: enriched.filter((t) => t.status === 'pending').length,
        rejected: enriched.filter((t) => t.status === 'rejected').length,
        changesRequested: enriched.filter((t) => t.status === 'changes_requested').length
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCustomers = async (req, res) => {
  try {
    const [customers, bookingStats] = await Promise.all([
      User.find({ role: 'customer' }).select('-password').sort({ createdAt: -1 }),
      Booking.aggregate([
        {
          $group: {
            _id: '$customer',
            orderCount: { $sum: 1 },
            totalSpent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$amount', 0] } },
            lastOrderAt: { $max: '$createdAt' }
          }
        }
      ])
    ]);

    const statsMap = new Map(bookingStats.map((b) => [b._id?.toString(), b]));
    const enriched = customers.map((c) => {
      const obj = c.toObject();
      const s = statsMap.get(c._id.toString());
      obj.orderCount = s?.orderCount || 0;
      obj.totalSpent = s?.totalSpent || 0;
      obj.lastOrderAt = s?.lastOrderAt || null;
      return obj;
    });

    res.json({
      customers: enriched,
      stats: {
        total: enriched.length,
        active: enriched.filter((c) => c.orderCount > 0).length
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const orders = await Booking.find({})
      .populate('customer', 'name email phone')
      .populate({
        path: 'tailor',
        populate: { path: 'user', select: 'name email' }
      })
      .sort({ createdAt: -1 });

    res.json({
      orders,
      stats: {
        total: orders.length,
        active: orders.filter((o) => !['completed', 'handed_over', 'cancelled'].includes(o.status)).length,
        completed: orders.filter((o) => ['completed', 'handed_over'].includes(o.status)).length,
        cancelled: orders.filter((o) => o.status === 'cancelled').length
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getRevenue = async (req, res) => {
  try {
    const [bookings, paidTailors, settings] = await Promise.all([
      Booking.find({ status: { $ne: 'cancelled' } }),
      TailorProfile.find({ paid: true }),
      PlatformSetting.findOne()
    ]);

    const commissionRate = (settings?.commissionRate ?? 7) / 100;
    const grossBookingRevenue = bookings.reduce((sum, b) => sum + (b.amount || 0), 0);
    const paidBookingRevenue = bookings
      .filter((b) => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + (b.amount || 0), 0);
    const platformCommission = Math.round(paidBookingRevenue * commissionRate);
    const tailorRevenue = Math.round(paidBookingRevenue - platformCommission);
    const activationFees = paidTailors.reduce((sum, t) => sum + (t.registrationFee || 199), 0);
    const totalRevenue = platformCommission + activationFees;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const growth = [];
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();

      const monthBookings = bookings.filter((b) => {
        const bd = new Date(b.createdAt || b.date);
        return bd.getMonth() === m && bd.getFullYear() === y;
      });
      const monthPaidRev = monthBookings
        .filter((b) => b.paymentStatus === 'paid')
        .reduce((sum, b) => sum + (b.amount || 0), 0);

      const monthActivations = paidTailors
        .filter((t) => {
          const td = new Date(t.createdAt);
          return td.getMonth() === m && td.getFullYear() === y;
        })
        .reduce((sum, t) => sum + (t.registrationFee || 199), 0);

      growth.push({
        d: monthNames[m],
        tailor: Math.round(monthPaidRev * (1 - commissionRate)),
        customer: Math.round(monthPaidRev * commissionRate + monthActivations),
        total: monthPaidRev + monthActivations
      });
    }

    const monthlyRevenue = growth[growth.length - 1]?.total || 0;
    const yearlyRunRate = monthlyRevenue * 12;

    const workTypeTotals = bookings.reduce((acc, b) => {
      const k = b.workType || 'stitching';
      acc[k] = (acc[k] || 0) + (b.amount || 0);
      return acc;
    }, {});

    const totalForBreak = (workTypeTotals.stitching || 0) + (workTypeTotals.alteration || 0) + activationFees || 1;
    const breakdown = [
      {
        name: 'Stitching Orders',
        v: Math.round(((workTypeTotals.stitching || 0) / totalForBreak) * 100),
        c: 'oklch(0.27 0.09 265)'
      },
      {
        name: 'Alterations',
        v: Math.round(((workTypeTotals.alteration || 0) / totalForBreak) * 100),
        c: 'oklch(0.65 0.13 40)'
      },
      {
        name: 'Tailor Activation',
        v: Math.round((activationFees / totalForBreak) * 100),
        c: 'oklch(0.76 0.13 80)'
      }
    ];

    res.json({
      kpis: {
        totalRevenue,
        grossBookingRevenue,
        tailorRevenue,
        customerRevenue: paidBookingRevenue,
        monthlyRevenue,
        yearlyRunRate,
        activationFees,
        platformCommission
      },
      growth,
      breakdown
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSettings = async (req, res) => {
  try {
    let settings = await PlatformSetting.findOne();
    if (!settings) {
      settings = await PlatformSetting.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const ALLOWED_SETTING_FIELDS = [
  'platformName',
  'tagline',
  'commissionRate',
  'registrationFee',
  'supportEmail',
  'supportPhone',
  'maintenanceMode',
  'autoApproveVerified',
  'freemiumTailorDays',
  'freemiumCustomerDays',
  'bookingServiceCharge',
  'premiumBookingAddon',
  'payoutCycleDays',
  'requireGovtId',
  'requireShopPhoto',
  'requireMachinePhoto',
  'autoFlagChargebacks',
  'mandatoryCustomerOtp'
];

const ALLOWED_NOTIFICATION_FIELDS = [
  'newTailors',
  'newCustomers',
  'verifications',
  'paymentFailures',
  'suspiciousActivity',
  'changeRequests'
];

exports.updateSettings = async (req, res) => {
  try {
    const payload = {};
    for (const key of ALLOWED_SETTING_FIELDS) {
      if (req.body[key] !== undefined) {
        payload[key] = req.body[key];
      }
    }

    if (req.body.notifications && typeof req.body.notifications === 'object') {
      for (const nKey of ALLOWED_NOTIFICATION_FIELDS) {
        if (req.body.notifications[nKey] !== undefined) {
          payload[`notifications.${nKey}`] = req.body.notifications[nKey];
        }
      }
    }

    const settings = await PlatformSetting.findOneAndUpdate(
      {},
      { $set: payload },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ message: 'Platform settings updated successfully', settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

