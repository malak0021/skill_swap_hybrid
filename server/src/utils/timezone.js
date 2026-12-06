/**
 * Time zone helpers (FR-36). Pure functions built on the built-in Intl API (no dependencies).
 */

function isValidTimeZone(timeZone) {
  if (typeof timeZone !== 'string') return false;
  const tz = timeZone.trim();
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// Offset (ms) of `timeZone` relative to UTC at the instant `utcMs`.
function getOffsetMs(utcMs, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  const parts = {};
  for (const p of dtf.formatToParts(new Date(utcMs))) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  const asIfUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asIfUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Converts a wall-clock date ("YYYY-MM-DD") and time ("HH:MM") in `timeZone` to an ISO UTC string.
 * Returns null when the inputs cannot be interpreted.
 */
function zonedTimeToUtcIso(dateStr, timeStr, timeZone) {
  if (!isValidTimeZone(timeZone)) return null;
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  const t = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(String(timeStr || '').trim());
  if (!d || !t) return null;
  const [year, month, day, hour, minute] = [d[1], d[2], d[3], t[1], t[2]].map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;

  const tz = timeZone.trim();
  const naive = Date.UTC(year, month - 1, day, hour, minute);
  // Two passes handle offsets that change (DST) near the requested time.
  let guess = naive - getOffsetMs(naive, tz);
  guess = naive - getOffsetMs(guess, tz);
  const result = new Date(guess);
  return Number.isNaN(result.getTime()) ? null : result.toISOString();
}

module.exports = { isValidTimeZone, zonedTimeToUtcIso };