const fs = require('fs');
const path = require('path');
const multer = require('multer');
const {
  UPLOAD_DIR,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_PREFIXES,
  MAX_UPLOAD_SIZE_BYTES
} = require('../../config/constants');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'mat-' + uniqueSuffix + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mimeAllowed = ALLOWED_MIME_PREFIXES.includes((file.mimetype || '').toLowerCase());
  if (ALLOWED_EXTENSIONS.includes(ext) && mimeAllowed) {
    cb(null, true);
  } else {
    cb(
      new Error('Invalid file type. Supported formats: PDF, PNG, JPG, WEBP, MP4, WEBM.'),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES }
});

module.exports = { upload };
