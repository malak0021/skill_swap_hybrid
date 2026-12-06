const crypto = require('crypto');
const { TOKEN_SECRET, TOKEN_TTL_MS } = require('../config/constants');

/**
 * Hashes a plaintext password using per-user random salt and scrypt.
 */
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

/**
 * Verifies a password against either salted scrypt hash or legacy plaintext.
 */
function verifyPassword(plainPassword, storedPassword) {
  if (!storedPassword || typeof plainPassword !== 'string') return false;
  if (storedPassword.startsWith('scrypt:')) {
    const parts = storedPassword.split(':');
    if (parts.length !== 3) return false;
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }
  return plainPassword === storedPassword;
}

function needsPasswordRehash(storedPassword) {
  return Boolean(storedPassword && !storedPassword.startsWith('scrypt:'));
}

/**
 * Signs a stateless HMAC-SHA256 session token (server-side secret only).
 */
function signToken(userId) {
  const payload = {
    sub: userId,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 session token and returns the payload or null.
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.sub || (payload.exp && Date.now() > payload.exp)) return null;
    return payload;
  } catch {
    return null;
  }
}

/**
 * Strips sensitive fields and enforces field-level privacy rules (AD-12, FR-29/30).
 * - Never exposes password or phone.
 * - Exposes email ONLY when includePrivate === true (self or revealed accepted swap).
 */
function sanitizeUser(user, includePrivate = false) {
  if (!user) return null;
  const { password, phone, email, walletBalance, totalEarnings, premiumUntil, credits, ...publicFields } = user;
  if (includePrivate) {
    return { ...publicFields, email, ...(walletBalance !== undefined ? { walletBalance: Number(walletBalance) || 0 } : {}), ...(totalEarnings !== undefined ? { totalEarnings: Number(totalEarnings) || 0 } : {}), ...(premiumUntil !== undefined ? { premiumUntil: premiumUntil || null } : {}), ...(credits !== undefined ? { credits: Number.isFinite(Number(credits)) ? Number(credits) : 20 } : {}) };
  }
  return publicFields;
}

module.exports = {
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  signToken,
  verifyToken,
  sanitizeUser
};
