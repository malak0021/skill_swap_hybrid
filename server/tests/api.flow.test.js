/**
 * End-to-end API test: real Express app + real JSON-file persistence in a temp dir.
 * Walks the full user journey: signup → request → accept → schedule with meeting link
 * → agenda → completion → review → chat.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers/testServer');

let ctx;
let alice;
let bob;
let swapId;

test.before(async () => {
  ctx = await startTestServer();
  alice = await ctx.signUp('Alice Student', 'alice@example.org', { age: 20 });
  bob = await ctx.signUp('Bob Student', 'bob@example.org', { age: 22 });
});
test.after(() => ctx.close());

test('health endpoint responds', async () => {
  const { status, data } = await ctx.call('GET', '/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('auth: duplicate email, bad credentials and protected routes', async () => {
  const dup = await ctx.call('POST', '/api/auth/signup', { body: { name: 'X', email: 'ALICE@example.org', password: 'secret123' } });
  assert.equal(dup.status, 400);
  const bad = await ctx.call('POST', '/api/auth/signin', { body: { email: 'alice@example.org', password: 'nope' } });
  assert.equal(bad.status, 401);
  const good = await ctx.call('POST', '/api/auth/signin', { body: { email: 'alice@example.org', password: 'secret123' } });
  assert.equal(good.status, 200);
  assert.ok(good.data.token);
  assert.equal(good.data.user.password, undefined);
  const noToken = await ctx.call('GET', `/api/swaps/${alice.user.id}`);
  assert.equal(noToken.status, 401);
  const otherUser = await ctx.call('GET', `/api/swaps/${bob.user.id}`, { token: alice.token });
  assert.equal(otherUser.status, 403);
});

test('swap request → accept', async () => {
  const bogus = await ctx.call('POST', '/api/swaps', { token: alice.token, body: { receiverId: bob.user.id } });
  assert.equal(bogus.status, 400);
  const created = await ctx.call('POST', '/api/swaps', {
    token: alice.token,
    body: { receiverId: bob.user.id, skillOffered: 'Python', skillWanted: 'Guitar' }
  });
  assert.equal(created.status, 201);
  swapId = created.data.swap.id;

  const selfAccept = await ctx.call('PUT', `/api/swaps/${swapId}/status`, { token: alice.token, body: { status: 'accepted' } });
  assert.equal(selfAccept.status, 403);
  const accepted = await ctx.call('PUT', `/api/swaps/${swapId}/status`, { token: bob.token, body: { status: 'accepted' } });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.data.swap.status, 'accepted');
});

test('meeting link: invalid links are rejected with a clear message and nothing is saved', async () => {
  for (const meetingLink of ['https://meet.google.com/new', 'not a link', 'javascript:alert(1)', 'https://meet.google.com/']) {
    const res = await ctx.call('PUT', `/api/swaps/${swapId}/schedule`, {
      token: alice.token,
      body: { sessionDate: '2026-12-20', sessionTime: '14:00', sessionDuration: 30, meetingLink }
    });
    assert.equal(res.status, 400, meetingLink);
    assert.ok(res.data.error);
  }
  const list = await ctx.call('GET', `/api/swaps/${alice.user.id}`, { token: alice.token });
  assert.equal(list.data[0].meetingLink, '');
  assert.equal(list.data[0].status, 'accepted');
});

test('meeting link: a real link is saved (normalized) and visible to both participants', async () => {
  const res = await ctx.call('PUT', `/api/swaps/${swapId}/schedule`, {
    token: alice.token,
    body: { sessionDate: '2026-12-20', sessionTime: '14:00', sessionDuration: 30, meetingLink: 'meet.google.com/abc-defg-hij' }
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.swap.status, 'scheduled');
  assert.equal(res.data.swap.meetingLink, 'https://meet.google.com/abc-defg-hij');

  const bobView = await ctx.call('GET', `/api/swaps/${bob.user.id}`, { token: bob.token });
  assert.equal(bobView.data[0].meetingLink, 'https://meet.google.com/abc-defg-hij');
  assert.equal(bobView.data[0].partner.email, 'alice@example.org');

  const notifs = await ctx.call('GET', `/api/notifications/${bob.user.id}`, { token: bob.token });
  assert.ok(notifs.data.some((n) => n.type === 'session_scheduled'));
});

test('meeting link: google-meet status endpoint is participant-only', async () => {
  const ok = await ctx.call('POST', `/api/swaps/${swapId}/google-meet`, { token: bob.token, body: {} });
  assert.equal(ok.status, 200);
  assert.equal(typeof ok.data.configured, 'boolean');
  const carol = await ctx.signUp('Carol', 'carol@example.org');
  const denied = await ctx.call('POST', `/api/swaps/${swapId}/google-meet`, { token: carol.token, body: {} });
  assert.equal(denied.status, 403);
  const deniedSchedule = await ctx.call('PUT', `/api/swaps/${swapId}/schedule`, { token: carol.token, body: { meetingLink: 'https://zoom.us/j/1234567' } });
  assert.equal(deniedSchedule.status, 403);
});

test('agenda: confirm requires exact duration, stale versions get 409', async () => {
  const tooLong = await ctx.call('PUT', `/api/swaps/${swapId}/agenda`, {
    token: alice.token,
    body: { agenda: [{ title: 'A', duration: 40 }], confirmAgenda: true }
  });
  assert.equal(tooLong.status, 400);
  const ok = await ctx.call('PUT', `/api/swaps/${swapId}/agenda`, {
    token: alice.token,
    body: { agenda: [{ title: 'A', duration: 10 }, { title: 'B', duration: 20 }], confirmAgenda: true, expectedVersion: 0 }
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.swap.agendaConfirmed, true);
  const stale = await ctx.call('PUT', `/api/swaps/${swapId}/agenda`, {
    token: bob.token,
    body: { agenda: [{ title: 'A', duration: 30 }], expectedVersion: 0 }
  });
  assert.equal(stale.status, 409);
});

test('completion → review updates the partner rating exactly once', async () => {
  const early = await ctx.call('POST', '/api/reviews', { token: alice.token, body: { swapId, revieweeId: bob.user.id, rating: 5 } });
  assert.equal(early.status, 400, 'cannot review before completion');

  const first = await ctx.call('PUT', `/api/swaps/${swapId}/complete`, { token: alice.token, body: {} });
  assert.equal(first.data.swap.status, 'scheduled');
  const second = await ctx.call('PUT', `/api/swaps/${swapId}/complete`, { token: bob.token, body: {} });
  assert.equal(second.data.swap.status, 'completed');

  const review = await ctx.call('POST', '/api/reviews', { token: alice.token, body: { swapId, revieweeId: bob.user.id, rating: 4, comment: 'Great' } });
  assert.equal(review.status, 201);
  assert.equal(review.data.newRating, 4);
  const again = await ctx.call('POST', '/api/reviews', { token: alice.token, body: { swapId, revieweeId: bob.user.id, rating: 5 } });
  assert.equal(again.status, 400);
  const badRating = await ctx.call('POST', '/api/reviews', { token: bob.token, body: { swapId, revieweeId: alice.user.id, rating: 9 } });
  assert.equal(badRating.status, 400);

  const reviews = await ctx.call('GET', `/api/reviews/${bob.user.id}`);
  assert.equal(reviews.data.length, 1);
});

test('chat: text, valid video link, and invalid video link', async () => {
  const text = await ctx.call('POST', '/api/messages', { token: alice.token, body: { receiverId: bob.user.id, text: 'hello' } });
  assert.equal(text.status, 201);
  const video = await ctx.call('POST', '/api/messages', {
    token: alice.token,
    body: { receiverId: bob.user.id, text: '', attachment: { isVideoLink: true, url: 'https://youtu.be/abc123', originalName: 'Video' } }
  });
  assert.equal(video.status, 201);
  const badVideo = await ctx.call('POST', '/api/messages', {
    token: alice.token,
    body: { receiverId: bob.user.id, attachment: { isVideoLink: true, url: 'javascript:alert(1)' } }
  });
  assert.equal(badVideo.status, 400);
  const empty = await ctx.call('POST', '/api/messages', { token: alice.token, body: { receiverId: bob.user.id } });
  assert.equal(empty.status, 400);
  const feed = await ctx.call('GET', `/api/messages/${bob.user.id}`, { token: bob.token });
  assert.equal(feed.data.length, 2);
});

test('profile + matching endpoints', async () => {
  const upd = await ctx.call('PUT', `/api/auth/profile/${alice.user.id}`, {
    token: alice.token,
    body: { faculty: 'Engineering', skillsToTeach: ['Python'], skillsToLearn: ['Guitar'] }
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.user.profileCompleted, true);
  await ctx.call('PUT', `/api/auth/profile/${bob.user.id}`, {
    token: bob.token,
    body: { skillsToTeach: ['Guitar'], skillsToLearn: ['Python'] }
  });
  const matches = await ctx.call('GET', `/api/matches/${alice.user.id}`, { token: alice.token });
  assert.equal(matches.data.matches[0].matchType, 'FULL_MATCH');
  const students = await ctx.call('GET', '/api/students');
  assert.ok(students.data.every((s) => s.email === undefined && s.password === undefined));
});
