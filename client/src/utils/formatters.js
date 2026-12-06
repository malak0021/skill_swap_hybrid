export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getInitials(name) {
  if (!name || !String(name).trim()) return 'U';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Strips any residual emoji symbols from server text so UI stays purely professional.
 */
export function cleanLabelText(text) {
  if (!text) return '';
  return String(text).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
}

/**
 * Relative time from an ISO string / Date / timestamp:
 * "Just now", "5 minutes ago", "2 hours ago", "Yesterday", "3 days ago", then a short date.
 * Returns '' when the value is missing or not a valid date (callers choose a fallback).
 * Timestamps slightly in the future (clock skew) are treated as "Just now".
 */
export function formatRelativeTime(value, now = Date.now()) {
  if (value === null || value === undefined || value === '') return '';
  const ts = value instanceof Date ? value.getTime() : new Date(value).getTime();
  if (!Number.isFinite(ts)) return '';

  const MINUTE = 60 * 1000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;
  const diff = now - ts;

  if (diff < MINUTE) return 'Just now';
  if (diff < HOUR) {
    const m = Math.floor(diff / MINUTE);
    return `${m} ${m === 1 ? 'minute' : 'minutes'} ago`;
  }
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    return `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  }

  const startOfDay = (ms) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const dayDiff = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
  if (dayDiff <= 1) return 'Yesterday';
  if (dayDiff < 7) return `${dayDiff} days ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}