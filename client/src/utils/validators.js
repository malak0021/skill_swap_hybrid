import { AGE_LIMITS } from '../config/constants.js';

/**
 * Parses an optional age field.
 * - empty string / null / undefined  -> { valid: true,  value: null }
 * - whole number within AGE_LIMITS   -> { valid: true,  value: <number> }
 * - anything else                    -> { valid: false, value: null }
 */
export function parseAge(raw) {
  if (raw === '' || raw === null || raw === undefined) return { valid: true, value: null };
  const num = Number(raw);
  if (Number.isNaN(num) || !Number.isInteger(num) || num < AGE_LIMITS.min || num > AGE_LIMITS.max) {
    return { valid: false, value: null };
  }
  return { valid: true, value: num };
}

/** "a, b ,, c" -> ['a', 'b', 'c'] */
export function parseSkillList(text) {
  return String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
