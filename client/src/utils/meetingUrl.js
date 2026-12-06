/**
 * Meeting-link rules. Mirrors server/src/modules/swaps/meetingService.js so the user gets
 * instant feedback in the form; the server stays the source of truth and re-validates.
 */
const MEET_HOST = 'meet.google.com';
const MEET_CODE_PATTERN = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/i;
const MEET_LOOKUP_PATTERN = /^\/lookup\/[\w-]+\/?$/i;
const PLACEHOLDER_MARKERS = ['placeholder', 'xyz-swap-demo'];
const PLACEHOLDER_HOSTS = ['example.com'];

export const MEET_HELPER_URL = 'https://meet.google.com/new';
export const PLACEHOLDER_REASON =
  'Please enter the actual generated meeting room URL, not meet.google.com/new or a placeholder.';

/** Adds https:// when a link was pasted without a scheme. */
export function normalizeMeetingUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  if (/^[^\s/?#]+\.[^\s/?#]+/.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function parseHttpUrl(value) {
  if (!value || /\s/.test(value)) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname.includes('.') ? parsed : null;
  } catch {
    return null;
  }
}

/** @returns {{valid: true, url: string} | {valid: false, reason: string}} */
export function validateMeetingUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { valid: false, reason: 'Meeting URL is empty.' };
  }
  const candidate = normalizeMeetingUrl(raw);
  const parsed = parseHttpUrl(candidate);
  if (!parsed) {
    return { valid: false, reason: 'Please provide a valid HTTP/HTTPS meeting URL.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  const lower = candidate.toLowerCase();
  const isPlaceholderHost = PLACEHOLDER_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  if (PLACEHOLDER_MARKERS.some((m) => lower.includes(m)) || isPlaceholderHost) {
    return { valid: false, reason: PLACEHOLDER_REASON };
  }

  if (hostname === MEET_HOST) {
    if (/^\/new\/?$/i.test(parsed.pathname)) {
      return { valid: false, reason: PLACEHOLDER_REASON };
    }
    if (!MEET_CODE_PATTERN.test(parsed.pathname) && !MEET_LOOKUP_PATTERN.test(parsed.pathname)) {
      return {
        valid: false,
        reason: 'This Google Meet link is incomplete. It should look like https://meet.google.com/abc-defg-hij.',
      };
    }
  }

  return { valid: true, url: candidate };
}

/**
 * Safe href for the "Join Meeting" button. Returns '' (no button) unless the stored link is
 * an http(s) URL, so a bad legacy value can never become a javascript: link.
 */
export function getJoinUrl(storedLink) {
  const candidate = normalizeMeetingUrl(storedLink || '');
  return parseHttpUrl(candidate) ? candidate : '';
}
