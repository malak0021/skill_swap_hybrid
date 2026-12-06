/**
 * App-wide constants. Keep magic numbers and storage keys here so every
 * module reads them from one place.
 */
export const POLL_INTERVAL_MS = 3000; // live refresh (AS-02 / AD-10)
export const REQUEST_TIMEOUT_MS = 5000; // fail visibly within 5 seconds (AS-11 / QA-AVL-01)
export const UPLOAD_TIMEOUT_MS = 25000;
export const TOAST_DURATION_MS = 4000;

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // must match the server limit

export const STORAGE_KEYS = {
  user: 'skill_swap_user',
  token: 'skill_swap_token',
};

export const AGE_LIMITS = { min: 16, max: 100 };
export const MIN_PASSWORD_LENGTH = 6;
export const DEFAULT_SESSION_MINUTES = 60;
export const DEFAULT_SESSION_TIME = '14:00';

export const TABS = {
  dashboard: 'dashboard',
  explore: 'explore',
  students: 'students',
  swaps: 'swaps',
  messages: 'messages',
  notifications: 'notifications',
  reviews: 'reviews',
  profile: 'profile',
  wallet: 'wallet',
};
