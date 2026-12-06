const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidTimeZone, zonedTimeToUtcIso } = require('../src/utils/timezone');
const { startTestServer } = require('./helpers/testServer');

test('isValidTimeZone accepts IANA names and rejects junk', () => {
  assert.equal(isValidTimeZone('Africa/Cairo'), true);
  assert.equal(isValidTimeZone('UTC'), true);
  for (const bad of ['Mars/Phobos', '', '   ', null, undefined, 42, 'x'.repeat(100)]) {
    assert.equal(isValidTimeZone(bad), false, String(bad));
  }
});

test('zonedTimeToUtcIso converts wall-clock time to the right UTC instant', () => {
  assert.equal(zonedTimeToUtcIso('2026-12-20', '14:00', 'Africa/Cairo'), '2026-12-20T12:00:00.000Z'); // UTC+2
  assert.equal(zonedTimeToUtcIso('2026-12-20', '09:00', 'America/New_York'), '2026-12-20T14:00:00.000Z'); // EST
  assert.equal(zonedTimeToUtcIso('2026-07-01', '12:00', 'America/New_York'), '2026-07-01T16:00:00.000Z'); // EDT
  assert.equal(zonedTimeToUtcIso('2026-12-20', '14:00', 'UTC'), '2026-12-20T14:00:00.000Z');
});

test('zonedTimeToUtcIso returns null for unusable input', () => {
  assert.equal(zonedTimeToUtcIso('bad', '14:00', 'UTC'), null);
  assert.equal(zonedTimeToUtcIso('2026-12-20', '25:00', 'UTC'), null);
  assert.equal(zonedTimeToUtcIso('2026-12-20', '14:00', 'Mars/Phobos'), null);
});

test('api: schedule stores the time zone and UTC instant; invalid zones are rejected', async () => {
  const ctx = await startTestServer();
  try {
    const alice = await ctx.signUp('Alice', 'alice-tz@example.org');
    const bob = await ctx.signUp('Bob', 'bob-tz@example.org');
    const created = await ctx.call('POST', '/api/swaps', {
      token: alice.token,
      body: { receiverId: bob.user.id, skillOffered: 'Python', skillWanted: 'Guitar' }
    });
    const swapId = created.data.swap.id;
    await ctx.call('PUT', `/api/swaps/${swapId}/status`, { token: bob.token, body: { status: 'accepted' } });

    const bad = await ctx.call('PUT', `/api/swaps/${swapId}/schedule`, {
      token: alice.token,
      body: { sessionDate: '2026-12-20', sessionTime: '14:00', sessionTimeZone: 'Mars/Phobos' }
    });
    assert.equal(bad.status, 400);

    const ok = await ctx.call('PUT', `/api/swaps/${swapId}/schedule`, {
      token: alice.token,
      body: { sessionDate: '2026-12-20', sessionTime: '14:00', sessionDuration: 30, sessionTimeZone: 'Africa/Cairo' }
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.data.swap.sessionTimeZone, 'Africa/Cairo');
    assert.equal(ok.data.swap.sessionStartUtc, '2026-12-20T12:00:00.000Z');

    const bobView = await ctx.call('GET', `/api/swaps/${bob.user.id}`, { token: bob.token });
    assert.equal(bobView.data[0].sessionTimeZone, 'Africa/Cairo');
    assert.equal(bobView.data[0].sessionStartUtc, '2026-12-20T12:00:00.000Z');
  } finally {
    await ctx.close();
  }
});