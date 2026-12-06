import test from 'node:test';
import assert from 'node:assert/strict';
import { canChatWith, countActiveSwaps, countUnread, getConversationPartners } from '../src/utils/conversations.js';
import { cleanLabelText, formatFileSize, getInitials } from '../src/utils/formatters.js';

const students = [{ id: 'me' }, { id: 'a' }, { id: 'b' }, { id: 'c' }];

test('conversation partners = people with message history or an accepted swap, never the user', () => {
  const result = getConversationPartners({
    students,
    messages: [{ senderId: 'a', receiverId: 'me' }],
    mySwaps: [{ partner: { id: 'b' }, status: 'accepted' }],
    currentUserId: 'me',
  });
  assert.deepEqual(result.map((s) => s.id), ['a', 'b']);
});

test('a pending / rejected swap alone does not make someone a conversation partner', () => {
  const result = getConversationPartners({
    students,
    messages: [],
    mySwaps: [
      { partner: { id: 'a' }, status: 'pending' },
      { partner: { id: 'b' }, status: 'rejected' },
      { partner: { id: 'c' }, status: 'scheduled' },
    ],
    currentUserId: 'me',
  });
  assert.deepEqual(result.map((s) => s.id), ['c']);
});

test('canChatWith needs an accepted, scheduled or completed swap with that partner', () => {
  const swaps = [
    { partner: { id: 'a' }, status: 'pending' },
    { partner: { id: 'b' }, status: 'accepted' },
    { partner: { id: 'c' }, status: 'completed' },
    { partner: { id: 'd' }, status: 'cancelled' },
  ];
  assert.equal(canChatWith(swaps, 'a'), false);
  assert.equal(canChatWith(swaps, 'b'), true);
  assert.equal(canChatWith(swaps, 'c'), true);
  assert.equal(canChatWith(swaps, 'd'), false);
  assert.equal(canChatWith(undefined, 'b'), false);
});

test('conversation partners tolerates missing data', () => {
  assert.deepEqual(getConversationPartners({ students: undefined, currentUserId: 'me' }), []);
});

test('countActiveSwaps counts pending / accepted / scheduled only', () => {
  const swaps = ['pending', 'accepted', 'scheduled', 'completed', 'rejected', 'cancelled'].map((status) => ({ status }));
  assert.equal(countActiveSwaps(swaps), 3);
});

test('countUnread', () => {
  assert.equal(countUnread([{ read: false }, { read: true }, { read: false }]), 2);
  assert.equal(countUnread(undefined), 0);
});

test('formatters', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(getInitials('Malak Rashed'), 'MR');
  assert.equal(getInitials('  '), 'U');
  assert.equal(getInitials('Madonna'), 'M');
  assert.equal(cleanLabelText('Design 🎨'), 'Design');
});