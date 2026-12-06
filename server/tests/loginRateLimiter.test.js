const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoginRateLimiter } = require('../src/middleware/loginRateLimiter');
const { startTestServer } = require('./helpers/testServer');

const req = { ip: '10.0.0.1' };

test('unit: blocks after the allowed number of failures and unblocks after the window', () => {
  let t = 1_000_000;
  const limiter = createLoginRateLimiter({ maxAttemptsPerAccount: 3, windowMs: 60_000, now: () => t });
  for (let i = 0; i < 3; i++) {
    assert.equal(limiter.check(req, 'a@x.com').blocked, false);
    limiter.recordFailure(req, 'a@x.com');
  }
  const gate = limiter.check(req, 'a@x.com');
  assert.equal(gate.blocked, true);
  assert.ok(gate.retryAfterSeconds > 0 && gate.retryAfterSeconds <= 60);
  assert.equal(limiter.check(req, 'other@x.com').blocked, false, 'other accounts are unaffected');
  t += 61_000;
  assert.equal(limiter.check(req, 'a@x.com').blocked, false);
});

test('unit: a successful login clears the account counter', () => {
  const limiter = createLoginRateLimiter({ maxAttemptsPerAccount: 3 });
  limiter.recordFailure(req, 'a@x.com');
  limiter.recordFailure(req, 'a@x.com');
  limiter.reset(req, 'a@x.com');
  limiter.recordFailure(req, 'a@x.com');
  assert.equal(limiter.check(req, 'a@x.com').blocked, false);
});

test('unit: the per-IP limit blocks many different accounts from one address', () => {
  const limiter = createLoginRateLimiter({ maxAttemptsPerAccount: 100, maxAttemptsPerIp: 4 });
  for (let i = 0; i < 4; i++) limiter.recordFailure(req, `u${i}@x.com`);
  assert.equal(limiter.check(req, 'new@x.com').blocked, true);
});

test('api: sign-in returns 429 after repeated failures and does not affect other accounts', async () => {
  const ctx = await startTestServer();
  try {
    await ctx.signUp('Dana', 'dana@example.org');
    await ctx.signUp('Eli', 'eli@example.org');
    for (let i = 0; i < 5; i++) {
      const r = await ctx.call('POST', '/api/auth/signin', { body: { email: 'dana@example.org', password: 'wrong-pass' } });
      assert.equal(r.status, 401);
    }
    const blocked = await ctx.call('POST', '/api/auth/signin', { body: { email: 'dana@example.org', password: 'wrong-pass' } });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.data.retryAfterSeconds > 0);
    const blockedEvenIfCorrect = await ctx.call('POST', '/api/auth/signin', { body: { email: 'dana@example.org', password: 'secret123' } });
    assert.equal(blockedEvenIfCorrect.status, 429);
    const other = await ctx.call('POST', '/api/auth/signin', { body: { email: 'eli@example.org', password: 'secret123' } });
    assert.equal(other.status, 200);
  } finally {
    await ctx.close();
  }
});