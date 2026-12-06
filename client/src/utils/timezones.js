/** Time zone helpers for the scheduling form (FR-36). */

export const COMMON_TIME_ZONES = [
  { value: 'Africa/Cairo', label: 'Cairo (Egypt)' },
  { value: 'Africa/Lagos', label: 'Lagos (Nigeria)' },
  { value: 'Africa/Nairobi', label: 'Nairobi (Kenya)' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (South Africa)' },
  { value: 'Asia/Riyadh', label: 'Riyadh (Saudi Arabia)' },
  { value: 'Asia/Dubai', label: 'Dubai (UAE)' },
  { value: 'Asia/Amman', label: 'Amman (Jordan)' },
  { value: 'Europe/Istanbul', label: 'Istanbul (Turkey)' },
  { value: 'Europe/London', label: 'London (UK)' },
  { value: 'Europe/Paris', label: 'Paris / Berlin / Rome' },
  { value: 'America/New_York', label: 'New York (US Eastern)' },
  { value: 'America/Chicago', label: 'Chicago (US Central)' },
  { value: 'America/Denver', label: 'Denver (US Mountain)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (US Pacific)' },
  { value: 'America/Sao_Paulo', label: 'São Paulo (Brazil)' },
  { value: 'Asia/Karachi', label: 'Karachi (Pakistan)' },
  { value: 'Asia/Kolkata', label: 'Kolkata (India)' },
  { value: 'Asia/Dhaka', label: 'Dhaka (Bangladesh)' },
  { value: 'Asia/Singapore', label: 'Singapore' },
  { value: 'Asia/Shanghai', label: 'Shanghai (China)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (Japan)' },
  { value: 'Australia/Sydney', label: 'Sydney (Australia)' },
  { value: 'Pacific/Auckland', label: 'Auckland (New Zealand)' },
  { value: 'UTC', label: 'UTC' },
];

export function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isValidTimeZone(timeZone) {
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

/** Dropdown options; always includes the browser zone and the currently selected zone. */
export function getTimeZoneOptions(selected) {
  const options = [...COMMON_TIME_ZONES];
  [getBrowserTimeZone(), selected].forEach((tz) => {
    if (tz && isValidTimeZone(tz) && !options.some((o) => o.value === tz)) {
      options.unshift({ value: tz, label: tz.replaceAll('_', ' ') });
    }
  });
  return options;
}

/** Formats a UTC ISO instant in the viewer's own time zone. Returns '' for missing/invalid values. */
export function formatLocalDateTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    });
  } catch {
    return d.toLocaleString();
  }
}