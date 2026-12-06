const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers/testServer');

let ctx;
let alice;
let bob;
let carol;
let swapId;

test.before(async () => {
  ctx = await startTestServer();
  alice = await ctx.signUp('Alice', 'alice-chat@example.org');
  bob = await ctx.signUp('Bob', 'bob-chat@example.org');
  carol = await ctx.signUp('Carol', 'carol-chat@example.org');
});
test.after(() => ctx.close());

const send = (from, to) =>
  ctx.call('POST', '/api/messages', { token: from.token, body: { receiverId: to.user.id, text: 'hi' } });

test('messaging is rejected with 403 when there is no swap at all', async () => {
  const res = await send(alice, bob);
  assert.equal(res.status, 403);
  assert.ok(res.data.error);
});

test('a pending swap still does not allow messaging (either direction)', async () => {
  const created = await ctx.call('POST', '/api/swaps', {
    token: alice.token,
    body: { receiverId: bob.user.id, skillOffered: 'Python', skillWanted: 'Guitar' }
  });
  assert.equal(created.status, 201);
  swapId = created.data.swap.id;
  assert.equal((await send(alice, bob)).status, 403);
  assert.equal((await send(bob, alice)).status, 403);
});

test('an accepted swap allows messaging in both directions', async () => {
  const accepted = await ctx.call('PUT', `/api/swaps/${swapId}/status`, { token: bob.token, body: { status: 'accepted' } });
  assert.equal(accepted.status, 200);
  assert.equal((await send(alice, bob)).status, 201);
  assert.equal((await send(bob, alice)).status, 201);
});

test('a third user cannot message an accepted pair member', async () => {
  assert.equal((await send(carol, bob)).status, 403);
  assert.equal((await send(carol, alice)).status, 403);
});

test('a rejected swap does not unlock messaging', async () => {
  const created = await ctx.call('POST', '/api/swaps', {
    token: carol.token,
    body: { receiverId: bob.user.id, skillOffered: 'Excel', skillWanted: 'Guitar' }
  });
  assert.equal(created.status, 201);
  await ctx.call('PUT', `/api/swaps/${created.data.swap.id}/status`, { token: bob.token, body: { status: 'rejected' } });
  assert.equal((await send(carol, bob)).status, 403);
});

test('unauthenticated requests are still rejected with 401', async () => {
  const res = await ctx.call('POST', '/api/messages', { body: { receiverId: bob.user.id, text: 'x' } });
  assert.equal(res.status, 401);
});