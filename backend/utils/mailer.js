const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

let transporterInstance = null;

const getTransporter = () => {
  if (!transporterInstance) {
    transporterInstance = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return transporterInstance;
};

const resolveLogoAttachment = () => {
  const logoPath = path.resolve(__dirname, '../../frontend/public/logo.jpeg');
  if (!fs.existsSync(logoPath)) {
    return [];
  }
  return [{ filename: 'logo.jpeg', path: logoPath, cid: 'logo' }];
};

const wrapEmailHtml = ({ heading = 'TAILOR ARENA', bodyHtml = '', footerNote = '' } = {}) => {
  const hasLogo = resolveLogoAttachment().length > 0;
  const headerBrand = hasLogo
    ? '<img src="cid:logo" alt="Tailor Arena" style="max-width: 140px; border-radius: 8px;">'
    : `<h1 style="color: #fff; margin: 0; letter-spacing: 2px;">${heading}</h1>`;

  return `
  <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #ddd; border-radius: 12px; overflow: hidden; background-color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
    <div style="background-color: #2D3436; padding: 28px; text-align: center;">
      ${headerBrand}
    </div>
    <div style="padding: 36px 40px; color: #2D3436;">
      ${bodyHtml}
    </div>
    <div style="background-color: #F1F2F6; padding: 20px; text-align: center; color: #95A5A6; font-size: 12px;">
      ${footerNote ? `<p style="margin: 0 0 6px 0;">${footerNote}</p>` : ''}
      <p style="margin: 0;">&copy; 2026 Tailor Arena. All rights reserved.</p>
      <p style="margin: 5px 0 0 0;">Empowering your style, one stitch at a time.</p>
    </div>
  </div>`;
};

const sendMailSafe = async (mailOptions = {}) => {
  try {
    const transporter = getTransporter();
    const attachments = mailOptions.attachments !== undefined
      ? mailOptions.attachments
      : (typeof mailOptions.html === 'string' && mailOptions.html.includes('cid:logo')
        ? resolveLogoAttachment()
        : []);

    const info = await transporter.sendMail({
      from: mailOptions.from || `"Tailor Arena" <${process.env.EMAIL_USER || 'noreply@tailorarena.in'}>`,
      ...mailOptions,
      attachments,
    });
    return { sent: true, info };
  } catch (error) {
    console.error('Email send failed:', error.message);
    return { sent: false, error };
  }
};

module.exports = {
  getTransporter,
  resolveLogoAttachment,
  wrapEmailHtml,
  sendMailSafe,
};
