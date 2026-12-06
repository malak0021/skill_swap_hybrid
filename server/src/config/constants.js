const path = require('path');

const PORT = Number(process.env.PORT) || 5001;
// DB / upload paths can be overridden (used by the test-suite to run on isolated temp data).
const DB_FILE = process.env.SKILL_SWAP_DB_FILE || path.join(__dirname, '..', '..', 'database.json');
const UPLOAD_DIR = process.env.SKILL_SWAP_UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads', 'materials');

const TOKEN_SECRET = process.env.SKILL_SWAP_SECRET || 'skill-swap-dev-session-secret-change-in-prod';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.mp4', '.webm'];
const ALLOWED_MIME_PREFIXES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'video/webm'
];
const MAX_UPLOAD_SIZE_BYTES = 50 * 1024 * 1024; // 50MB

const SUPPORTED_CATEGORIES = ['All', 'Design', 'Programming', 'Language', 'Business', 'Music'];

module.exports = {
  PORT,
  DB_FILE,
  UPLOAD_DIR,
  TOKEN_SECRET,
  TOKEN_TTL_MS,
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_PREFIXES,
  MAX_UPLOAD_SIZE_BYTES,
  SUPPORTED_CATEGORIES
};
