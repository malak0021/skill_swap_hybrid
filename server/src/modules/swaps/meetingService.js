/**
 * Isolated Meeting Integration Service (AD-09 / QA-MOD-04 / AS-08).
 * Google Calendar / Meet credentials never leave the server.
 * When credentials are absent, returns a truthful manual-link workflow instead of fake links.
 *
 * Pure functions only — no DB or Express access — so the rules are unit-testable.
 * The client mirrors these rules in client/src/utils/meetingUrl.js for instant feedback.
 */
const { isHttpUrl } = require('../../utils/url');

const MEET_HOST = 'meet.google.com';
// Real Google Meet room codes look like "abc-defg-hij".
const MEET_CODE_PATTERN = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i;
const MEET_LOOKUP_PATTERN = /^\/lookup\/[\w-]+\/?$/i;
const PLACEHOLDER_MARKERS = ['placeholder', 'xyz-swap-demo'];
const PLACEHOLDER_HOSTS = ['example.com'];
const HELPER_URL = 'https://meet.google.com/new';

/**
 * Adds https:// when the user pasted a link without a scheme
 * (e.g. "meet.google.com/abc-defg-hij"). Anything that already has a scheme is left untouched.
 */
function normalizeMeetingUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  if (/^[^\s/?#]+\.[^\s/?#]+/.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function isPlaceholderHost(hostname) {
  return PLACEHOLDER_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

function validateRealMeetingUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'Meeting URL is empty.' };
  }

  const candidate = normalizeMeetingUrl(rawUrl);
  if (!isHttpUrl(candidate)) {
    return { valid: false, reason: 'Please provide a valid HTTP/HTTPS meeting URL.' };
  }

  const parsed = new URL(candidate);
  const hostname = parsed.hostname.toLowerCase();
  const lower = candidate.toLowerCase();

  if (PLACEHOLDER_MARKERS.some((m) => lower.includes(m)) || isPlaceholderHost(hostname)) {
    return {
      valid: false,
      reason: 'Please enter the actual generated meeting room URL, not meet.google.com/new or a placeholder.'
    };
  }

  if (hostname === MEET_HOST) {
    const path = parsed.pathname;
    if (/^\/new\/?$/i.test(path)) {
      return {
        valid: false,
        reason: 'Please enter the actual generated meeting room URL, not meet.google.com/new or a placeholder.'
      };
    }
    if (!MEET_CODE_PATTERN.test(path) && !MEET_LOOKUP_PATTERN.test(path)) {
      return {
        valid: false,
        reason: 'This Google Meet link is incomplete. It should look like https://meet.google.com/abc-defg-hij.'
      };
    }
  }

  return { valid: true, url: candidate };
}

function getGoogleMeetIntegrationStatus() {
  const hasGoogleCreds = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  );

  if (!hasGoogleCreds) {
    return {
      configured: false,
      helperUrl: HELPER_URL,
      message:
        'Google Calendar OAuth credentials are not configured on the server. Open meet.google.com/new, create a room, and paste the real meeting link.'
    };
  }

  return {
    configured: true,
    helperUrl: HELPER_URL
  };
}

module.exports = {
  normalizeMeetingUrl,
  validateRealMeetingUrl,
  getGoogleMeetIntegrationStatus
};
