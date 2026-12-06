/** Unit tests of the swap business rules — plain objects in, plain objects out, no HTTP. */
const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/modules/swaps/swaps.service');

function makeDb() {
  return {
    users: [
      { id: 'a', name: 'Alice', email: 'a@x.com', faculty: 'Eng' },
      { id: 'b', name: 'Bob', email: 'b@x.com', faculty: 'Art' },
      { id: 'c', name: 'Cara', email: 'c@x.com', faculty: 'Sci' }
    ],
    swaps: [],
    notifications: [],
    messages: [],
    reviews: []
  };
}

function accepted(db) {
  const swap = service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: 'Python', skillWanted: 'Design' });
  service.changeSwapStatus(db, swap.id, 'b', 'accepted');
  return swap;
}

const expectHttp = (status, re) => (err) => {
  assert.equal(err.statusCode, status);
  if (re) assert.match(err.message, re);
  return true;
};

test('createSwapRequest builds a pending swap with a default 15+15 agenda and notifies the receiver', () => {
  const db = makeDb();
  const swap = service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: ' Python ', skillWanted: 'Design' });
  assert.equal(swap.status, 'pending');
  assert.equal(swap.skillOffered, 'Python');
  assert.equal(swap.sessionDuration, 30);
  assert.deepEqual(swap.agenda.map((i) => i.duration), [15, 15]);
  assert.equal(db.notifications.length, 1);
  assert.equal(db.notifications[0].userId, 'b');
  assert.equal(db.notifications[0].read, false);
});

test('createSwapRequest rejects unknown peers and duplicate active swaps', () => {
  const db = makeDb();
  assert.throws(() => service.createSwapRequest(db, 'a', { receiverId: 'zzz', skillOffered: 'x', skillWanted: 'y' }), expectHttp(404));
  service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: 'x', skillWanted: 'y' });
  assert.throws(() => service.createSwapRequest(db, 'b', { receiverId: 'a', skillOffered: 'x', skillWanted: 'y' }), expectHttp(400, /already exists/));
});

test('status machine: only receiver accepts/declines, only sender cancels, only from pending', () => {
  const db = makeDb();
  const swap = service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: 'x', skillWanted: 'y' });
  assert.throws(() => service.changeSwapStatus(db, swap.id, 'a', 'accepted'), expectHttp(403));
  assert.throws(() => service.changeSwapStatus(db, swap.id, 'b', 'cancelled'), expectHttp(403));
  assert.throws(() => service.changeSwapStatus(db, swap.id, 'c', 'accepted'), expectHttp(403));
  assert.throws(() => service.changeSwapStatus(db, 'nope', 'b', 'accepted'), expectHttp(404));
  service.changeSwapStatus(db, swap.id, 'b', 'accepted');
  assert.equal(swap.status, 'accepted');
  assert.throws(() => service.changeSwapStatus(db, swap.id, 'b', 'rejected'), expectHttp(400, /Cannot change/));
});

test('accepting notifies the sender', () => {
  const db = makeDb();
  accepted(db);
  assert.ok(db.notifications.some((n) => n.type === 'swap_accepted' && n.userId === 'a'));
});

test('scheduleSwap stores a normalized meeting link and marks the swap scheduled', () => {
  const db = makeDb();
  const swap = accepted(db);
  service.scheduleSwap(db, swap.id, 'a', {
    sessionDate: '2026-12-20',
    sessionTime: '14:00',
    sessionDuration: 30,
    meetingLink: 'meet.google.com/abc-defg-hij'
  });
  assert.equal(swap.status, 'scheduled');
  assert.equal(swap.meetingLink, 'https://meet.google.com/abc-defg-hij');
  assert.equal(swap.agendaConfirmed, true, '15+15 agenda matches a 30 min session');
  assert.ok(db.notifications.some((n) => n.type === 'session_scheduled' && n.userId === 'b'));
});

test('scheduleSwap with an invalid link changes nothing', () => {
  const db = makeDb();
  const swap = accepted(db);
  assert.throws(
    () => service.scheduleSwap(db, swap.id, 'a', { sessionDate: '2026-12-20', meetingLink: 'https://meet.google.com/new' }),
    expectHttp(400)
  );
  assert.equal(swap.status, 'accepted');
  assert.equal(swap.sessionDate, '');
  assert.equal(swap.meetingLink, '');
});

test('scheduleSwap clears the link when an empty string is sent, keeps it when omitted', () => {
  const db = makeDb();
  const swap = accepted(db);
  service.scheduleSwap(db, swap.id, 'a', { meetingLink: 'https://meet.google.com/abc-defg-hij' });
  service.scheduleSwap(db, swap.id, 'b', { sessionTime: '10:00' });
  assert.equal(swap.meetingLink, 'https://meet.google.com/abc-defg-hij');
  service.scheduleSwap(db, swap.id, 'b', { meetingLink: '' });
  assert.equal(swap.meetingLink, '');
});

test('scheduleSwap validates duration and swap state', () => {
  const db = makeDb();
  const pending = service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: 'x', skillWanted: 'y' });
  assert.throws(() => service.scheduleSwap(db, pending.id, 'a', {}), expectHttp(400, /accepted or scheduled/));
  service.changeSwapStatus(db, pending.id, 'b', 'accepted');
  assert.throws(() => service.scheduleSwap(db, pending.id, 'a', { sessionDuration: 0 }), expectHttp(400, /positive/));
  assert.throws(() => service.scheduleSwap(db, pending.id, 'c', {}), expectHttp(403));
});

test('updateAgenda enforces exact duration on confirm and bumps the version', () => {
  const db = makeDb();
  const swap = accepted(db);
  const v0 = swap.agendaVersion;
  const longAgenda = [{ title: 'Intro', duration: 20 }, { title: 'Practice', duration: 20 }];
  assert.throws(() => service.updateAgenda(db, swap.id, 'a', { agenda: longAgenda, confirmAgenda: true }), expectHttp(400, /exactly match/));
  const ok = [{ title: 'Intro', duration: 10 }, { title: 'Practice', duration: 20 }];
  service.updateAgenda(db, swap.id, 'a', { agenda: ok, confirmAgenda: true });
  assert.equal(swap.agendaConfirmed, true);
  assert.equal(swap.agendaVersion, v0 + 1);
});

test('updateAgenda uses optimistic concurrency (409 on stale version)', () => {
  const db = makeDb();
  const swap = accepted(db);
  const agenda = [{ title: 'Only', duration: 30 }];
  service.updateAgenda(db, swap.id, 'a', { agenda, expectedVersion: 0 });
  assert.throws(() => service.updateAgenda(db, swap.id, 'b', { agenda, expectedVersion: 0 }), expectHttp(409));
});

test('updateAgenda rejects items without title or positive integer duration', () => {
  const db = makeDb();
  const swap = accepted(db);
  assert.throws(() => service.updateAgenda(db, swap.id, 'a', { agenda: [{ title: '', duration: 5 }] }), expectHttp(400));
  assert.throws(() => service.updateAgenda(db, swap.id, 'a', { agenda: [{ title: 'x', duration: 2.5 }] }), expectHttp(400));
});

test('completion needs both participants before the swap becomes completed', () => {
  const db = makeDb();
  const swap = accepted(db);
  service.confirmCompletion(db, swap.id, 'a');
  assert.equal(swap.status, 'accepted');
  service.confirmCompletion(db, swap.id, 'a'); // idempotent
  assert.deepEqual(swap.confirmedBy, ['a']);
  service.confirmCompletion(db, swap.id, 'b');
  assert.equal(swap.status, 'completed');
  assert.equal(db.notifications.filter((n) => n.type === 'swap_completed').length, 2);
  assert.throws(() => service.confirmCompletion(db, swap.id, 'c'), expectHttp(403));
});

test('listSwapsForUser hides the partner email until the swap is accepted', () => {
  const db = makeDb();
  const swap = service.createSwapRequest(db, 'a', { receiverId: 'b', skillOffered: 'x', skillWanted: 'y' });
  assert.equal(service.listSwapsForUser(db, 'a')[0].partner.email, 'Visible after acceptance');
  service.changeSwapStatus(db, swap.id, 'b', 'accepted');
  const mine = service.listSwapsForUser(db, 'a')[0];
  assert.equal(mine.partner.email, 'b@x.com');
  assert.equal(mine.isSender, true);
  assert.equal(service.listSwapsForUser(db, 'c').length, 0);
});

test('paid session holds wallet funds and settles 90% to provider / 10% to platform after mutual completion', () => {
  const db = makeDb();
  db.users[0].walletBalance = 200;
  db.users[1].walletBalance = 0;
  db.users[1].totalEarnings = 0;
  const swap = service.createSwapRequest(db, 'a', {
    receiverId: 'b', skillOffered: 'English', skillWanted: 'Photoshop',
    exchangeMode: 'paid', sessionPrice: 100
  });
  assert.equal(db.users[0].walletBalance, 100);
  assert.equal(swap.paymentStatus, 'paid_held_in_escrow');
  service.changeSwapStatus(db, swap.id, 'b', 'accepted');
  service.confirmCompletion(db, swap.id, 'a');
  assert.equal(swap.status, 'accepted');
  service.confirmCompletion(db, swap.id, 'b');
  assert.equal(swap.status, 'completed');
  assert.equal(db.users[1].walletBalance, 90);
  assert.equal(db.users[1].totalEarnings, 90);
  assert.equal(db.platform.revenue, 10);
  assert.equal(swap.paymentStatus, 'settled');
});

test('rejected paid session refunds the requester wallet', () => {
  const db = makeDb();
  db.users[0].walletBalance = 200;
  const swap = service.createSwapRequest(db, 'a', {
    receiverId: 'b', skillOffered: 'English', skillWanted: 'Photoshop',
    exchangeMode: 'paid', sessionPrice: 100
  });
  assert.equal(db.users[0].walletBalance, 100);
  service.changeSwapStatus(db, swap.id, 'b', 'rejected');
  assert.equal(db.users[0].walletBalance, 200);
  assert.equal(swap.paymentStatus, 'refunded');
});
