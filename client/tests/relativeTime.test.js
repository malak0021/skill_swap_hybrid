import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRelativeTime } from '../src/utils/formatters.js';

// Local-time constructors so the "calendar day" logic is timezone-independent.
const now = new Date(2026, 11, 6, 12, 0, 0).getTime();
const ago = (ms) => new Date(now - ms).toISOString();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

test('under a minute (and slightly future timestamps) is "Just now"', () => {
  assert.equal(formatRelativeTime(ago(10 * 1000), now), 'Just now');
  assert.equal(formatRelativeTime(new Date(now + 30 * 1000).toISOString(), now), 'Just now');
});

test('minutes and hours use singular / plural correctly', () => {
  assert.equal(formatRelativeTime(ago(1 * MIN), now), '1 minute ago');
  assert.equal(formatRelativeTime(ago(5 * MIN), now), '5 minutes ago');
  assert.equal(formatRelativeTime(ago(1 * HOUR), now), '1 hour ago');
  assert.equal(formatRelativeTime(ago(2 * HOUR), now), '2 hours ago');
});

test('previous calendar day is "Yesterday", then "N days ago", then a date', () => {
  assert.equal(formatRelativeTime(new Date(2026, 11, 5, 9, 0).toISOString(), now), 'Yesterday');
  assert.equal(formatRelativeTime(new Date(2026, 11, 3, 9, 0).toISOString(), now), '3 days ago');
  assert.ok(formatRelativeTime(new Date(2026, 10, 1, 9, 0).toISOString(), now).includes('2026'));
});

test('missing or invalid values return an empty string instead of throwing', () => {
  for (const bad of [undefined, null, '', 'not-a-date', {}, NaN]) {
    assert.equal(formatRelativeTime(bad, now), '', String(bad));
  }
});