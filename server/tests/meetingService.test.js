const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateRealMeetingUrl,
  normalizeMeetingUrl,
  getGoogleMeetIntegrationStatus
} = require('../src/modules/swaps/meetingService');

test('accepts a real Google Meet room link', () => {
  const r = validateRealMeetingUrl('https://meet.google.com/abc-defg-hij');
  assert.equal(r.valid, true);
  assert.equal(r.url, 'https://meet.google.com/abc-defg-hij');
});

test('keeps query strings such as ?authuser=0', () => {
  const r = validateRealMeetingUrl('https://meet.google.com/abc-defg-hij?authuser=0');
  assert.equal(r.valid, true);
  assert.equal(r.url, 'https://meet.google.com/abc-defg-hij?authuser=0');
});

test('adds https:// when the user pastes a link without a scheme', () => {
  assert.equal(normalizeMeetingUrl('meet.google.com/abc-defg-hij'), 'https://meet.google.com/abc-defg-hij');
  const r = validateRealMeetingUrl('  meet.google.com/abc-defg-hij  ');
  assert.equal(r.valid, true);
  assert.equal(r.url, 'https://meet.google.com/abc-defg-hij');
});

test('accepts other real providers (Zoom, Teams)', () => {
  assert.equal(validateRealMeetingUrl('https://zoom.us/j/123456789?pwd=abc').valid, true);
  assert.equal(validateRealMeetingUrl('https://teams.microsoft.com/l/meetup-join/xyz').valid, true);
});

test('rejects meet.google.com/new (the "create room" helper page)', () => {
  assert.equal(validateRealMeetingUrl('https://meet.google.com/new').valid, false);
  assert.equal(validateRealMeetingUrl('meet.google.com/new/').valid, false);
});

test('rejects incomplete Google Meet links', () => {
  assert.equal(validateRealMeetingUrl('https://meet.google.com/').valid, false);
  assert.equal(validateRealMeetingUrl('https://meet.google.com/abc').valid, false);
});

test('does not reject a real room code that merely starts with "new"', () => {
  // old substring check blocked every URL containing "meet.google.com/new"
  assert.equal(validateRealMeetingUrl('https://meet.google.com/new-abcd-efg').valid, true);
});

test('rejects placeholders and example domains', () => {
  assert.equal(validateRealMeetingUrl('https://meet.google.com/xyz-swap-demo').valid, false);
  assert.equal(validateRealMeetingUrl('https://example.com/room').valid, false);
  assert.equal(validateRealMeetingUrl('https://zoom.us/j/placeholder').valid, false);
});

test('rejects empty, non-string, non-http and malformed input', () => {
  for (const bad of ['', '   ', null, undefined, 42, 'javascript:alert(1)', 'ftp://files.example.org/x', 'not a url', 'http://localhost:3000/x']) {
    assert.equal(validateRealMeetingUrl(bad).valid, false, `should reject ${String(bad)}`);
  }
});

test('integration status is honest when Google credentials are missing', () => {
  const saved = { ...process.env };
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_REFRESH_TOKEN;
  try {
    const status = getGoogleMeetIntegrationStatus();
    assert.equal(status.configured, false);
    assert.equal(status.helperUrl, 'https://meet.google.com/new');
    process.env.GOOGLE_CLIENT_ID = 'a';
    process.env.GOOGLE_CLIENT_SECRET = 'b';
    process.env.GOOGLE_REFRESH_TOKEN = 'c';
    assert.equal(getGoogleMeetIntegrationStatus().configured, true);
  } finally {
    process.env = saved;
  }
});
