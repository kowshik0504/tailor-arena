const PDFDocument = require('pdfkit');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TailorProfile = require('../models/TailorProfile');
const otpGenerator = require('otp-generator');
const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');
const { normalizeUploadPath } = require('../middleware/upload');

// ================= TOKEN =================
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// ================= TEMP STORAGE =================
const tempUsers = {};

// ================= EMAIL FUNCTION =================
const sendOTP = async (email, otp, name = 'Valued Customer') => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  // Path to logo (public/logo.jpeg)
  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({
      filename: 'logo.jpeg',
      path: logoPath,
      cid: 'logo'
    });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Verification Code - Tailor Arena',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1);">
        <div style="background-color: #2D3436; padding: 20px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 150px; border-radius: 8px;">' : '<h1 style="color: #fff; margin: 0;">Tailor Arena</h1>'}
        </div>
        <div style="padding: 40px; background-color: #ffffff;">
            <h2 style="color: #2D3436; margin-top: 0;">Hello ${name},</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">Welcome to <strong>Tailor Arena</strong>! To proceed with your request, please use the following One-Time Password (OTP):</p>
            
            <div style="margin: 30px 0; text-align: center;">
                <div style="display: inline-block; padding: 15px 40px; background-color: #F1F2F6; border: 2px dashed #0984E3; border-radius: 8px;">
                    <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #0984E3;">${otp}</span>
                </div>
            </div>
            
            <p style="color: #D63031; font-size: 14px; text-align: center;"><strong>Note:</strong> This OTP is valid for only 5 minutes.</p>
            <p style="color: #636E72; font-size: 14px; line-height: 1.6; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">If you didn't request this, you can safely ignore this email. Someone might have typed your email address by mistake.</p>
        </div>
        <div style="background-color: #F1F2F6; padding: 20px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 5px 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
            <p style="margin: 5px 0;">Empowering your style, one stitch at a time.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

// ================= FREEMIUM WELCOME EMAIL =================
exports.sendFreemiumEmail = async (email, name) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Welcome to Tailor Arena - Your Journey Starts Here! 🧵',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0; letter-spacing: 2px;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436;">
            <h2 style="margin-top: 0; font-size: 24px;">Congratulations, ${name.split(' ')[0]}!</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">We are excited to inform you that your professional profile is now <strong>live</strong> on Tailor Arena. You are now visible to customers looking for quality stitching in your area.</p>
            
            <div style="background-color: #F8F9FA; padding: 25px; border-radius: 12px; margin: 30px 0; border-left: 5px solid #6C63FF;">
                <h3 style="color: #6C63FF; margin-top: 0; font-size: 18px;">The Freemium Advantage</h3>
                <p style="color: #2D3436; font-size: 15px; margin-bottom: 0; line-height: 1.5;">
                    As part of our commitment to your growth, your account is active on a <strong>Freemium model</strong>. This means:
                </p>
                <ul style="color: #2D3436; font-size: 15px; padding-left: 20px; margin-top: 10px;">
                    <li><strong>No Upfront Cost:</strong> Joining and listing your services is completely free.</li>
                    <li><strong>Activation Fee:</strong> You only pay a one-time activation fee of <strong>₹199</strong> when you receive your <strong>first booking</strong>.</li>
                </ul>
            </div>

            <h4 style="margin-bottom: 10px;">Next Steps:</h4>
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="color: #636E72; font-size: 14px;">
                <tr><td width="30" style="vertical-align: top; padding-bottom: 10px;">✅</td><td style="padding-bottom: 10px;">Check your dashboard daily for new requests.</td></tr>
                <tr><td width="30" style="vertical-align: top; padding-bottom: 10px;">✅</td><td style="padding-bottom: 10px;">Add your best stitching rates to attract more customers.</td></tr>
                <tr><td width="30" style="vertical-align: top; padding-bottom: 10px;">✅</td><td style="padding-bottom: 10px;">When a request arrives, pay the ₹199 fee to unlock customer contact details.</td></tr>
            </table>

            <div style="text-align: center; margin-top: 40px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" style="background-color: #6C63FF; color: white; padding: 16px 35px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block; box-shadow: 0 4px 10px rgba(108, 99, 255, 0.3);">Access Your Dashboard</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
            <p style="margin: 5px 0;">Empowering your style, one stitch at a time.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

// ================= BOOKING STATUS EMAILS =================

exports.sendAcceptanceEmail = async (email, name, tailorName, date, time, bookingId) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Booking is Accepted! 🧵✨',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436; text-align: center;">
            <div style="font-size: 50px; margin-bottom: 20px;">🎉</div>
            <h2 style="margin-top: 0; font-size: 24px; color: #2D3436;">Great news, ${name}!</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">Your booking with <strong>${tailorName}</strong> has been <strong>ACCEPTED</strong>. The tailor is ready for your visit!</p>
            
            <div style="background-color: #F8F9FA; padding: 25px; border-radius: 12px; margin: 30px 0; border: 1px solid #6C63FF; display: inline-block; width: 80%;">
                <h3 style="color: #6C63FF; margin-top: 0; font-size: 18px;">Appointment Details</h3>
                <p style="margin: 10px 0; font-size: 15px;"><strong>Date:</strong> ${new Date(date).toDateString()}</p>
                <p style="margin: 10px 0; font-size: 15px;"><strong>Time:</strong> ${time}</p>
            </div>

            <p style="color: #636E72; font-size: 14px; line-height: 1.6;">Please visit the shop at your scheduled time. If you need to navigate or call the tailor, check your dashboard.</p>

            <div style="text-align: center; margin-top: 40px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/customer/order/${bookingId}" style="background-color: #6C63FF; color: white; padding: 16px 35px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">View Booking Details</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

exports.sendRejectionEmail = async (email, name, tailorName, reason) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Update regarding your booking request',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436;">
            <h2 style="margin-top: 0; font-size: 22px; color: #2D3436;">Hello ${name},</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">Thank you for your interest in <strong>${tailorName}</strong>. We regret to inform you that the tailor is unable to accept your booking request at this time.</p>
            
            <div style="background-color: #FFF5F5; padding: 20px; border-radius: 12px; margin: 25px 0; border-left: 5px solid #E53E3E;">
                <h3 style="color: #E53E3E; margin-top: 0; font-size: 16px;">Reason for Rejection:</h3>
                <p style="color: #2D3436; font-size: 15px; margin-bottom: 0;">${reason}</p>
            </div>

            <p style="color: #636E72; font-size: 14px; line-height: 1.6;">Don't worry! There are many other talented tailors available on Tailor Arena. You can browse and book another professional right away.</p>

            <div style="text-align: center; margin-top: 40px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/customer" style="background-color: #2D3436; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Browse Other Tailors</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

exports.sendCompletionEmail = async (email, name, tailorName, dressType, amount = 0, baseAmountPaid = 0, bookingId) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  const paidBase = Math.min(baseAmountPaid || 0, amount || 0);
  const remainingAmount = Math.max(0, (amount || 0) - paidBase);
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Order is Ready! 👗✨',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436; text-align: center;">
            <div style="font-size: 50px; margin-bottom: 20px;">👗</div>
            <h2 style="margin-top: 0; font-size: 24px;">Great news, ${name}!</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">Your <strong>${dressType}</strong> is successfully completed by <strong>${tailorName}</strong> and is ready for pickup/delivery!</p>
            
            <div style="background-color: #F0FFF4; padding: 25px; border-radius: 12px; margin: 30px 0; border: 1px solid #48BB78; text-align: left;">
                <h3 style="color: #2F855A; margin-top: 0; font-size: 18px; text-align: center;">Order Payment Details</h3>
                <p style="margin: 10px 0; color: #2F855A; text-align: center;">Thank you for choosing Tailor Arena. We hope you love your new outfit!</p>
                <hr style="border: 0; border-top: 1px solid #C6F6D5; margin: 15px 0;">
                <div style="display: flex; justify-content: space-between; font-size: 16px; margin-bottom: 10px;">
                    <span style="color: #2D3436;">Total Order Amount:</span>
                    <strong style="color: #2D3436;">₹${amount}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 16px; margin-bottom: 10px;">
                    <span style="color: #2D3436;">Base Amount Paid:</span>
                    <strong style="color: #48BB78;">₹${paidBase}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: bold; margin-top: 15px; padding-top: 15px; border-top: 2px dashed #C6F6D5;">
                    <span style="color: #E53E3E;">Remaining Balance:</span>
                    <strong style="color: #E53E3E;">₹${remainingAmount}</strong>
                </div>
            </div>

            ${remainingAmount > 0 ? `
            <div style="margin-top: 30px; display: flex; flex-direction: column; gap: 15px; align-items: center;">
                <a href="${frontendUrl}/customer/dummy-payment?orderId=${bookingId}&amount=${remainingAmount}&method=cash" style="background-color: #6C5CE7; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; width: 80%; display: block;">Pay by Cash to Tailor</a>
                <a href="${frontendUrl}/customer/dummy-payment?orderId=${bookingId}&amount=${remainingAmount}&method=online" style="background-color: #0984E3; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; width: 80%; display: block;">Pay Online</a>
            </div>
            ` : ''}

            <div style="text-align: center; margin-top: 40px;">
                <a href="${frontendUrl}/customer" style="color: #636E72; text-decoration: underline; font-size: 14px;">View in Dashboard</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

// Unified delay email supporting both (email, name, tailorName, newDate)
// and (email, name, dressType, tailorName, reason, expectedDate, delayCount)
exports.sendDelayEmail = async (email, name, arg3, arg4, reason, expectedDate, delayCount) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    const logoPath = path.join(__dirname, '../../public/logo.jpeg');
    let attachments = [];
    if (fs.existsSync(logoPath)) {
      attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
    }

    const isDetailed = expectedDate !== undefined || reason !== undefined;
    const tailorName = isDetailed ? (arg4 || 'Your Tailor') : (arg3 || 'Your Tailor');
    const dressType = isDetailed ? arg3 : null;
    const targetDate = isDetailed ? expectedDate : arg4;

    await transporter.sendMail({
      from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: isDetailed ? 'Update regarding your order delivery 🕒' : 'Apology: Your Order Delivery is Rescheduled 🧵🙏',
      html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #2D3436; padding: 30px; text-align: center;">
              ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
          </div>
          <div style="padding: 40px; color: #2D3436;">
              <h2 style="margin-top: 0; font-size: 22px;">Hello ${name},</h2>
              <p style="color: #636E72; font-size: 16px; line-height: 1.6;">
                ${dressType
                  ? `Your tailor, <strong>${tailorName}</strong>, has updated the handover date for your <strong>${dressType}</strong>.`
                  : `We sincerely apologize, but <strong>${tailorName}</strong> needs a little more time to perfect your order. Quality is our priority, and we want to ensure everything is perfect.`}
              </p>
              ${reason ? `<p style="color: #636E72; font-size: 15px;"><strong>Reason for delay:</strong> ${reason}</p>` : ''}
              <div style="background-color: #FFFBEB; padding: 25px; border-radius: 12px; margin: 30px 0; border: 1px solid #D97706; text-align: center;">
                  <h3 style="color: #D97706; margin-top: 0; font-size: 18px;">New Expected Completion</h3>
                  <p style="margin: 10px 0; font-size: 20px; font-weight: bold; color: #D97706;">${new Date(targetDate).toDateString()}</p>
              </div>
              ${delayCount !== undefined ? `<p style="font-size: 0.85em; color: #7f8c8d; text-align: center;">Disclaimer: This delay process is only allowed 3 times per order. (Current delays: ${delayCount}/3)</p>` : ''}
              <div style="text-align: center; margin-top: 40px;">
                  <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/customer" style="background-color: #2D3436; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Check Status</a>
              </div>
          </div>
          <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
              <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
          </div>
      </div>
      `,
      attachments
    });
  } catch (error) {
    console.error('Error sending delay email:', error);
  }
};

exports.sendStartWorkEmail = async (email, name, tailorName, dressType, tailorId, bookingId) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Good News: Work Started Early! 🪡✨',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436; text-align: center;">
            <div style="font-size: 50px; margin-bottom: 20px;">🪡</div>
            <h2 style="margin-top: 0; font-size: 24px;">Great News, ${name}!</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">The tailor <strong>${tailorName}</strong> was free and has decided to <strong>START WORK EARLY</strong> on your <strong>${dressType}</strong>!</p>
            
            <div style="background-color: #EBF8FF; padding: 25px; border-radius: 12px; margin: 30px 0; border: 1px solid #3182CE;">
                <h3 style="color: #2B6CB0; margin-top: 0; font-size: 18px;">Status Update: In Progress Early</h3>
                <p style="margin: 10px 0; color: #2B6CB0;">Book your new slot fast. We'll notify you as soon as it's ready!</p>
            </div>

            <div style="text-align: center; margin-top: 40px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/book/${tailorId}?updateBooking=${bookingId}" style="background-color: #3182CE; color: white; padding: 16px 35px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">Book New Slot</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

exports.sendSlotUpdateEmail = async (email, name, tailorName, date, time) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const logoPath = path.join(__dirname, '../../public/logo.jpeg');
  let attachments = [];
  if (fs.existsSync(logoPath)) {
    attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
  }

  await transporter.sendMail({
    from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Booking Slot Updated Successfully! 📅✅',
    html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #2D3436; padding: 30px; text-align: center;">
            ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
        </div>
        <div style="padding: 40px; color: #2D3436;">
            <h2 style="margin-top: 0; font-size: 22px;">Hello ${name},</h2>
            <p style="color: #636E72; font-size: 16px; line-height: 1.6;">Your booking slot with <strong>${tailorName}</strong> has been <strong>UPDATED</strong> as per your request.</p>
            
            <div style="background-color: #F8F9FA; padding: 25px; border-radius: 12px; margin: 30px 0; border: 1px solid #6C63FF; text-align: center;">
                <h3 style="color: #6C63FF; margin-top: 0; font-size: 18px;">New Updated Slot</h3>
                <p style="margin: 10px 0; font-size: 16px;"><strong>Date:</strong> ${new Date(date).toDateString()}</p>
                <p style="margin: 10px 0; font-size: 16px;"><strong>Time:</strong> ${time}</p>
            </div>

            <p style="color: #636E72; font-size: 14px; line-height: 1.6; text-align: center; font-style: italic;">"Please ensure you acknowledge and visit the tailor accordingly at this new time."</p>

            <div style="text-align: center; margin-top: 40px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/customer" style="background-color: #2D3436; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">View in Dashboard</a>
            </div>
        </div>
        <div style="background-color: #F1F2F6; padding: 25px; text-align: center; color: #B2BEC3; font-size: 12px;">
            <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
        </div>
    </div>
    `,
    attachments: attachments
  });
};

// SEND OTP
exports.sendSignupOTP = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (role === 'admin') {
      return res.status(403).json({ message: 'Cannot register as admin' });
    }
    const safeRole = role && ['customer', 'tailor'].includes(role) ? role : 'customer';
    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const otp = otpGenerator.generate(6, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false,
    });

    tempUsers[normalizedEmail] = {
      name,
      email: normalizedEmail,
      password,
      role: safeRole,
      otp,
      expires: Date.now() + 5 * 60 * 1000,
    };

    await sendOTP(normalizedEmail, otp, name);

    res.json({ message: 'OTP sent to email' });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyTailorOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const tailor = await TailorProfile.findOne({ email });
    
    if (!tailor) {
      return res.status(404).json({ message: 'Tailor not found' });
    }

    if (tailor.verificationOTP !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (Date.now() > tailor.verificationOTPExpires) {
      return res.status(400).json({ message: 'OTP has expired' });
    }

    tailor.isVerified = true;
    tailor.verificationOTP = undefined;
    tailor.verificationOTPExpires = undefined;
    await tailor.save();

    res.json({ message: 'Email verified successfully. You can now log in.' });

  } catch (error) {
    console.error('Verify Tailor OTP Error:', error);
    res.status(500).json({ message: 'Error verifying OTP' });
  }
};

exports.sendHandoverEmail = async (booking) => {
  try {
    if (!booking?.customer?.email || !booking?.tailor) return;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });

    const email = booking.customer.email;
    const name = booking.customer.name || 'Customer';
    const dressType = booking.dressType;
    const tailorName = booking.tailor.shopName || 'Tailor Arena';
    
    const { buildInvoicePDF } = require("../utils/pdfGenerator");
    const doc = new PDFDocument({ margin: 50 });
    let buffers = [];
    doc.on("data", buffers.push.bind(buffers));
    buildInvoicePDF(booking, doc);

    const pdfBuffer = await new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));
    });

    await transporter.sendMail({
      from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Your clothes have been handed over & Invoice!',
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
        <h2 style="color: #2D3436; text-align: center;">Order Completed & Handed Over</h2>
        <p>Hi ${name},</p>
        <p>Your <strong>${dressType}</strong> has been successfully handed over by <strong>${tailorName}</strong>.</p>
        <p>We have attached the official invoice PDF to this email for your records.</p>
        <p>Thank you for choosing Tailor Arena! We hope you love your new outfit.</p>
        <p>Best Regards,<br>Tailor Arena Team</p>
      </div>`,
      attachments: [{
        filename: `Invoice_${booking._id.toString().slice(-8).toUpperCase()}.pdf`,
        content: pdfBuffer
      }]
    });
  } catch (error) {
    console.error('Error sending handover email:', error);
  }
};

// VERIFY OTP & CREATE USER
exports.verifySignupOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const tempUser = tempUsers[normalizedEmail];

    if (!tempUser) {
      return res.status(400).json({ message: 'No OTP request found' });
    }

    if (tempUser.otp !== otp || tempUser.expires < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const user = await User.create({
      name: tempUser.name,
      email: tempUser.email,
      password: tempUser.password, // model hashes
      role: tempUser.role,
    });

    delete tempUsers[normalizedEmail];

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= LOGIN =================
exports.login = async (req, res) => {
  try {
    const { email, password, deviceId } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // 2FA Flow
    const testEmails = (process.env.TEST_BYPASS_2FA_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    if (user.preferences && user.preferences.twoFactorAuth && !testEmails.includes(normalizedEmail)) {
      // Check if device is trusted
      const isTrusted = user.trustedDevices.some(
        d => d.deviceId === deviceId && d.expiresAt > Date.now()
      );

      if (!isTrusted) {
        // Generate and send OTP for 2FA
        const otp = otpGenerator.generate(6, { digits: true, lowerCaseAlphabets: false, upperCaseAlphabets: false, specialChars: false });
        user.otp = otp;
        user.otpExpires = Date.now() + 5 * 60 * 1000;
        await user.save();
        
        await sendOTP(normalizedEmail, otp, user.name);

        return res.json({ 
          require2FA: true, 
          email: user.email,
          message: 'OTP sent for Two-Factor Authentication' 
        });
      }
    }

    let extraData = {};
    if (user.role === 'tailor') {
      const profile = await TailorProfile.findOne({ user: user._id });
      if (profile) {
        extraData = {
          shopName: profile.shopName,
          phone: profile.phone,
          gstin: profile.gstin,
          established: profile.established,
        };
      }
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location,
      preferences: user.preferences || {},
      ...extraData,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= VERIFY 2FA LOGIN =================
exports.verify2FALogin = async (req, res) => {
  try {
    const { email, otp, deviceId, trustDevice } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Clear OTP
    user.otp = undefined;
    user.otpExpires = undefined;

    // Trust device if requested
    if (trustDevice && deviceId) {
      user.trustedDevices.push({
        deviceId,
        expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
      });
    }

    await user.save();

    let extraData = {};
    if (user.role === 'tailor') {
      const profile = await TailorProfile.findOne({ user: user._id });
      if (profile) {
        extraData = {
          shopName: profile.shopName,
          phone: profile.phone,
          gstin: profile.gstin,
          established: profile.established,
        };
      }
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location,
      preferences: user.preferences || {},
      ...extraData,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= UPDATE PREFERENCES =================
exports.updatePreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { emailNotifications, smsReminders, twoFactorAuth, whatsappUpdates } = req.body;

    if (!user.preferences) user.preferences = {};
    if (emailNotifications !== undefined) user.preferences.emailNotifications = emailNotifications;
    if (smsReminders !== undefined) user.preferences.smsReminders = smsReminders;
    if (twoFactorAuth !== undefined) user.preferences.twoFactorAuth = twoFactorAuth;
    if (whatsappUpdates !== undefined) user.preferences.whatsappUpdates = whatsappUpdates;

    await user.save();
    res.json({ message: 'Preferences updated successfully', preferences: user.preferences });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= FORGOT PASSWORD (OTP) =================

// SEND OTP
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const otp = otpGenerator.generate(6, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false,
    });

    user.otp = otp;
    user.otpExpires = Date.now() + 5 * 60 * 1000;
    user.resetOtpVerified = false;

    await user.save();

    await sendOTP(normalizedEmail, otp, user.name);

    res.json({ message: 'OTP sent to your email' });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// VERIFY RESET OTP
exports.verifyResetOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.resetOtpVerified = true;
    await user.save();

    res.json({ message: 'OTP verified' });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const normalizedEmail = email ? email.toLowerCase().trim() : '';

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    if (!user.resetOtpVerified || !user.otpExpires || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'Please verify your reset OTP first' });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    user.password = newPassword; // auto hashed
    user.otp = undefined;
    user.otpExpires = undefined;
    user.resetOtpVerified = false;

    await user.save();

    res.json({ message: 'Password reset successful' });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= PROFILE =================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= UPDATE PROFILE =================
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, email, phone, language, location } = req.body;

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (language) user.language = language;
    if (location) {
      user.location = { ...user.location, ...location };
    }

    if (email && email !== user.email) {
      const normalizedEmail = email.toLowerCase().trim();
      const emailExists = await User.findOne({ email: normalizedEmail });
      if (emailExists) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      user.email = normalizedEmail;
    }

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      language: user.language,
      location: user.location,
      role: user.role,
      profilePic: user.profilePic,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= PROFILE PIC =================
exports.uploadProfilePic = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.profilePic = normalizeUploadPath(req.file.path);

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePic: user.profilePic,
      token: generateToken(user._id)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= SAVE LOCATION =================
exports.saveLocation = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.location = {
      street: req.body.street,
      area: req.body.area,
      city: req.body.city,
      pincode: req.body.pincode,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
    };
    user.isProfileComplete = true;
    await user.save();

    res.json({ message: "Location saved successfully" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= CHECK ROLE BY EMAIL =================
exports.checkRole = async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("role name");
    if (!user) {
      return res.status(404).json({ message: "No account found with this email" });
    }

    res.json({ role: user.role, name: user.name });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= PAYMENT FAILED EMAIL =================
exports.sendPaymentFailedEmail = async (email, name, orderId, method, reason, amount) => {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    const logoPath = path.join(__dirname, '../../public/logo.jpeg');
    let attachments = [];
    if (fs.existsSync(logoPath)) {
      attachments.push({ filename: 'logo.jpeg', path: logoPath, cid: 'logo' });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const displayOrderId = orderId ? orderId.toString().slice(-6).toUpperCase() : 'UNKNOWN';

    await transporter.sendMail({
      from: `"Tailor Arena" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Payment Failed - Action Required ⚠️',
      html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #2D3436; padding: 30px; text-align: center;">
              ${fs.existsSync(logoPath) ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px;">' : '<h1 style="color: #fff; margin: 0;">TAILOR ARENA</h1>'}
          </div>
          <div style="padding: 40px; color: #2D3436;">
              <h2 style="margin-top: 0; font-size: 24px; color: #E53E3E; text-align: center;">Payment Failed</h2>
              <p style="font-size: 16px; line-height: 1.6; text-align: center;">Hi ${name},</p>
              <p style="font-size: 16px; line-height: 1.6; text-align: center;">We encountered an issue with your payment for Order <strong>#TA-${displayOrderId}</strong>.</p>
              
              <div style="background-color: #FFF5F5; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #FEB2B2; text-align: center;">
                  <p style="margin: 0; color: #C53030; font-weight: bold; font-size: 15px;">Reason: ${reason}</p>
              </div>

              <p style="font-size: 15px; line-height: 1.6; text-align: center; color: #4A5568;">
                  Don't worry! You can easily try again using the button below. Your chosen payment method was: <strong>${method ? method.toUpperCase() : 'ONLINE'}</strong>.
              </p>

              <div style="text-align: center; margin-top: 35px;">
                  <a href="${frontendUrl}/customer/dummy-payment?orderId=${orderId}&amount=${amount || 0}&method=${method || 'online'}" style="background-color: #E53E3E; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Pay Again via ${method ? method.toUpperCase() : 'ONLINE'}</a>
              </div>
          </div>
          <div style="background-color: #F8F9FA; padding: 20px; text-align: center; border-top: 1px solid #EEE;">
              <p style="margin: 0; color: #A0AEC0; font-size: 13px;">Need help? Reply to this email to contact support.</p>
              <p style="margin: 5px 0 0 0; color: #A0AEC0; font-size: 13px;">&copy; 2026 Tailor Arena. All rights reserved.</p>
          </div>
      </div>
      `,
      attachments: attachments
    });
  } catch (error) {
    console.error('Error sending payment failed email:', error);
  }
};

// ================= SAVED TAILORS =================
exports.getSavedTailors = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedTailors',
      populate: { path: 'user', select: 'name email profilePic' }
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json((user.savedTailors || []).filter(Boolean));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.toggleSavedTailor = async (req, res) => {
  try {
    const { tailorId } = req.params;
    const tailor = await TailorProfile.findById(tailorId);
    if (!tailor) {
      return res.status(404).json({ message: 'Tailor not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!Array.isArray(user.savedTailors)) user.savedTailors = [];
    const idx = user.savedTailors.findIndex((id) => id.toString() === tailorId);
    let saved = false;
    if (idx !== -1) {
      user.savedTailors.splice(idx, 1);
      saved = false;
    } else {
      user.savedTailors.push(tailor._id);
      saved = true;
    }

    await user.save();
    res.json({ saved, savedTailors: user.savedTailors });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ================= SAVED MEASUREMENTS =================
exports.getMeasurements = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('savedMeasurements');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user.savedMeasurements || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addMeasurement = async (req, res) => {
  try {
    const { label, type, garment, notes, values } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!Array.isArray(user.savedMeasurements)) user.savedMeasurements = [];
    user.savedMeasurements.push({
      label: label || garment || type || 'Custom',
      type: type || garment || label || 'Custom',
      notes: notes || '',
      values: values || {},
      updatedAt: new Date()
    });

    await user.save();
    const created = user.savedMeasurements[user.savedMeasurements.length - 1];
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateMeasurement = async (req, res) => {
  try {
    const { id } = req.params;
    const { label, type, garment, notes, values } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const measurement = user.savedMeasurements.id(id);
    if (!measurement) {
      return res.status(404).json({ message: 'Measurement not found' });
    }

    if (label !== undefined || garment !== undefined) {
      measurement.label = label !== undefined ? label : garment;
    }
    if (type !== undefined || garment !== undefined) {
      measurement.type = type !== undefined ? type : garment;
    }
    if (notes !== undefined) measurement.notes = notes;
    if (values !== undefined) measurement.values = values;
    measurement.updatedAt = new Date();

    await user.save();
    res.json(measurement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteMeasurement = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const measurement = user.savedMeasurements.id(id);
    if (!measurement) {
      return res.status(404).json({ message: 'Measurement not found' });
    }

    measurement.deleteOne();
    await user.save();
    res.json({ message: 'Measurement deleted', id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
