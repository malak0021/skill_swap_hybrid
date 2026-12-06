const test = require('node:test');
const assert = require('node:assert/strict');

// Test-only value; the real app refuses to start without SKILL_SWAP_SECRET.
process.env.SKILL_SWAP_SECRET =
  process.env.SKILL_SWAP_SECRET || 'test-only-secret-not-for-production-use-0123456789';

const {
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  signToken,
  verifyToken,
  sanitizeUser
} = require('../src/utils/security');

test('hashPassword produces a salted scrypt hash that verifies', () => {
  const h1 = hashPassword('secret123');
  const h2 = hashPassword('secret123');
  assert.match(h1, /^scrypt:[0-9a-f]+:[0-9a-f]+$/);
  assert.notEqual(h1, h2, 'salt must differ per hash');
  assert.equal(verifyPassword('secret123', h1), true);
  assert.equal(verifyPassword('wrong', h1), false);
});

test('legacy plaintext passwords still verify and are flagged for rehash', () => {
  assert.equal(verifyPassword('malak123', 'malak123'), true);
  assert.equal(needsPasswordRehash('malak123'), true);
  assert.equal(needsPasswordRehash(hashPassword('x')), false);
});

test('tokens round-trip and reject tampering', () => {
  const token = signToken('usr_1');
  assert.equal(verifyToken(token).sub, 'usr_1');
  const [payload, sig] = token.split('.');
  assert.equal(verifyToken(`${payload}.${sig.slice(0, -2)}xx`), null);
  assert.equal(verifyToken('garbage'), null);
  assert.equal(verifyToken(null), null);
});

test('sanitizeUser never leaks password/phone and hides email unless private', () => {
  const user = { id: 'u', name: 'N', email: 'n@x.com', password: 'p', phone: '1' };
  assert.deepEqual(sanitizeUser(user), { id: 'u', name: 'N' });
  assert.deepEqual(sanitizeUser(user, true), { id: 'u', name: 'N', email: 'n@x.com' });
  assert.equal(sanitizeUser(null), null);
});