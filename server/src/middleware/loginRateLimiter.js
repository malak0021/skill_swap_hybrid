/**
 * Failed-login rate limiter (in-memory, single process, no dependencies).
 * - per account+IP: maxAttemptsPerAccount failures per window
 * - per IP:         maxAttemptsPerIp failures per window
 * Successful sign-in clears the account counter, so legitimate users are not punished for old typos.
 */
function createLoginRateLimiter({
  maxAttemptsPerAccount = 5,
  maxAttemptsPerIp = 20,
  windowMs = 15 * 60 * 1000,
  now = () => Date.now()
} = {}) {
  const buckets = new Map(); // key -> { count, resetAt }

  function getBucket(key) {
    const bucket = buckets.get(key);
    if (!bucket) return null;
    if (bucket.resetAt <= now()) {
      buckets.delete(key);
      return null;
    }
    return bucket;
  }

  function prune() {
    const t = now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= t) buckets.delete(key);
    }
  }

  function keysFor(req, email) {
    const ip = (req && (req.ip || (req.socket && req.socket.remoteAddress))) || 'unknown';
    const account = String(email || '').toLowerCase().trim();
    return { ipKey: `ip:${ip}`, accountKey: `acct:${ip}|${account}` };
  }

  function check(req, email) {
    const { ipKey, accountKey } = keysFor(req, email);
    const account = getBucket(accountKey);
    const ip = getBucket(ipKey);
    let waitMs = 0;
    if (account && account.count >= maxAttemptsPerAccount) waitMs = Math.max(waitMs, account.resetAt - now());
    if (ip && ip.count >= maxAttemptsPerIp) waitMs = Math.max(waitMs, ip.resetAt - now());
    if (waitMs > 0) return { blocked: true, retryAfterSeconds: Math.ceil(waitMs / 1000) };
    return { blocked: false, retryAfterSeconds: 0 };
  }

  function recordFailure(req, email) {
    if (buckets.size > 5000) prune();
    const { ipKey, accountKey } = keysFor(req, email);
    for (const key of [ipKey, accountKey]) {
      const bucket = getBucket(key);
      if (bucket) bucket.count += 1;
      else buckets.set(key, { count: 1, resetAt: now() + windowMs });
    }
  }

  function reset(req, email) {
    buckets.delete(keysFor(req, email).accountKey);
  }

  return { check, recordFailure, reset };
}

module.exports = { createLoginRateLimiter };