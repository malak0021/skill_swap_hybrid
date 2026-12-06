import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { getJoinUrl, normalizeMeetingUrl, validateMeetingUrl } from '../src/utils/meetingUrl.js';

test('accepts a real Google Meet room link', () => {
  assert.deepEqual(validateMeetingUrl('https://meet.google.com/abc-defg-hij'), {
    valid: true,
    url: 'https://meet.google.com/abc-defg-hij',
  });
});

test('adds https:// to links pasted without a scheme', () => {
  assert.equal(normalizeMeetingUrl('  meet.google.com/abc-defg-hij '), 'https://meet.google.com/abc-defg-hij');
  assert.equal(validateMeetingUrl('meet.google.com/abc-defg-hij').url, 'https://meet.google.com/abc-defg-hij');
});

test('rejects the meet.google.com/new helper page, placeholders and incomplete Meet links', () => {
  assert.equal(validateMeetingUrl('https://meet.google.com/new').valid, false);
  assert.equal(validateMeetingUrl('https://example.com/room').valid, false);
  assert.equal(validateMeetingUrl('https://zoom.us/j/placeholder').valid, false);
  assert.equal(validateMeetingUrl('https://meet.google.com/').valid, false);
});

test('does not reject a real room code that merely starts with "new"', () => {
  assert.equal(validateMeetingUrl('https://meet.google.com/new-abcd-efg').valid, true);
});

test('rejects empty and non-http input', () => {
  for (const bad of ['', '   ', null, undefined, 'javascript:alert(1)', 'not a url', 'ftp://a.b.org/x']) {
    assert.equal(validateMeetingUrl(bad).valid, false, `should reject ${String(bad)}`);
  }
});

test('getJoinUrl only ever returns a safe http(s) link', () => {
  assert.equal(getJoinUrl('https://meet.google.com/abc-defg-hij'), 'https://meet.google.com/abc-defg-hij');
  assert.equal(getJoinUrl('meet.google.com/abc-defg-hij'), 'https://meet.google.com/abc-defg-hij'); // legacy value
  assert.equal(getJoinUrl(''), '');
  assert.equal(getJoinUrl(undefined), '');
  assert.equal(getJoinUrl('javascript:alert(1)'), '');
});

// The form validates with this client copy, the server re-validates with its own copy.
// This parity check fails if the two rule sets ever drift apart.
test('client and server meeting-link rules agree on every case', () => {
  const require = createRequire(import.meta.url);
  const server = require('../../server/src/modules/swaps/meetingService.js');
  const cases = [
    'https://meet.google.com/abc-defg-hij',
    'meet.google.com/abc-defg-hij?authuser=0',
    'https://meet.google.com/new',
    'https://meet.google.com/new/',
    'https://meet.google.com/new-abcd-efg',
    'https://meet.google.com/',
    'https://meet.google.com/abc',
    'https://meet.google.com/lookup/my-room',
    'https://zoom.us/j/123456789?pwd=abc',
    'https://teams.microsoft.com/l/meetup-join/xyz',
    'https://example.com/room',
    'https://foo.example.com/room',
    'https://zoom.us/j/placeholder',
    'https://x.org/xyz-swap-demo',
    'javascript:alert(1)',
    'ftp://files.example.org/x',
    'http://localhost:3000/x',
    'hello world',
    '',
    '   ',
  ];
  for (const input of cases) {
    const c = validateMeetingUrl(input);
    const s = server.validateRealMeetingUrl(input);
    assert.equal(c.valid, s.valid, `validity differs for ${JSON.stringify(input)}`);
    if (c.valid) assert.equal(c.url, s.url, `normalized url differs for ${JSON.stringify(input)}`);
    else assert.equal(c.reason, s.reason, `reason differs for ${JSON.stringify(input)}`);
  }
});
