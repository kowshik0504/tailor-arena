const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    let folderName = 'anonymous';
    if (req.user && req.user.email) {
      // Use email as folder name, replacing invalid characters if necessary
      folderName = req.user.email.replace(/[^a-zA-Z0-9@.-]/g, '_');
    }
    const finalDir = path.join(uploadDir, folderName);
    
    if (!fs.existsSync(finalDir)) {
      fs.mkdirSync(finalDir, { recursive: true });
    }
    cb(null, finalDir);
  },
  filename(req, file, cb) {
    const safeName = path.basename(file.originalname || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedPDF = /pdf/;
  const allowedImage = /jpeg|jpg|png|webp/;
  const ext = path.extname(file.originalname).toLowerCase().slice(1);

  const pdfFields = ['aadharDoc', 'govtId'];
  const imageFields = ['machinePhoto', 'profilePic', 'tailorPhoto', 'shopPhoto', 'passportPhoto'];

  if (pdfFields.includes(file.fieldname)) {
    if (allowedPDF.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`${file.fieldname} must be a PDF file`), false);
    }
  } else if (imageFields.includes(file.fieldname)) {
    if (allowedImage.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`${file.fieldname} must be an image (jpg, png, webp)`), false);
    }
  } else {
    cb(new Error('Unsupported upload field'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const normalizeUploadPath = (filePath) => {
  if (!filePath) return '';
  const normalized = String(filePath).replace(/\\/g, '/');
  const idx = normalized.lastIndexOf('/uploads/');
  if (idx !== -1) return normalized.slice(idx);
  if (normalized.startsWith('uploads/')) return `/${normalized}`;
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
};

upload.normalizeUploadPath = normalizeUploadPath;

module.exports = upload;
