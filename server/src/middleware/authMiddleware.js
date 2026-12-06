const { verifyToken } = require('../utils/security');

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.query && typeof req.query.token === 'string') {
    return req.query.token.trim();
  }
  return null;
}

/**
 * Enforces a valid signed session token and attaches req.authUserId.
 */
function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
  }
  req.authUserId = payload.sub;
  next();
}

/**
 * Attaches req.authUserId if a valid token is supplied, without blocking public requests.
 */
function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.authUserId = payload.sub;
    }
  }
  next();
}

module.exports = {
  requireAuth,
  optionalAuth
};
