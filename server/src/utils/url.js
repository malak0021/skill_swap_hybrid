/**
 * URL helpers shared by modules that accept user supplied links
 * (meeting rooms, chat video links).
 */

/**
 * Returns true only for well-formed absolute http(s) URLs with a real host
 * (e.g. "https://youtu.be/abc"). Rejects javascript:, data:, relative paths,
 * hosts without a dot and anything containing whitespace.
 */
function isHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const value = rawUrl.trim();
  if (!value || /\s/.test(value)) return false;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  return parsed.hostname.includes('.');
}

module.exports = { isHttpUrl };
