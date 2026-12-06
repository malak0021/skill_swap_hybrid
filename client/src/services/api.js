import { REQUEST_TIMEOUT_MS, UPLOAD_TIMEOUT_MS, STORAGE_KEYS } from '../config/constants';

// Override per environment with VITE_API_BASE_URL (e.g. in client/.env.local).
const API_BASE = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5001/api';

export function getAuthToken() {
  try {
    return localStorage.getItem(STORAGE_KEYS.token) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.token, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.token);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns a full URL for protected attachments, including the signed session token
 * so browser <img>, <video>, and <a> elements pass server participant authorization.
 */
export function getAuthorizedAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const baseRoot = API_BASE.replace(/\/api$/, '');
  const token = getAuthToken();
  const separator = assetPath.includes('?') ? '&' : '?';
  return token ? `${baseRoot}${assetPath}${separator}token=${encodeURIComponent(token)}` : `${baseRoot}${assetPath}`;
}

async function request(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || REQUEST_TIMEOUT_MS);

  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Server request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  // Auth & Profile
  signIn: (payload) => request('/auth/signin', { method: 'POST', body: JSON.stringify(payload) }),
  signUp: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  updateProfile: (userId, payload) =>
    request(`/auth/profile/${userId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Discovery & Matching
  getSkills: () => request('/skills'),
  getStudents: () => request('/students'),
  getMatches: (userId) => request(`/matches/${userId}`),

  // Swaps, Scheduling & Agenda
  getSwaps: (userId) => request(`/swaps/${userId}`),
  createSwap: (payload) => request('/swaps', { method: 'POST', body: JSON.stringify(payload) }),
  updateSwapStatus: (swapId, status) =>
    request(`/swaps/${swapId}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  scheduleSwap: (swapId, payload) =>
    request(`/swaps/${swapId}/schedule`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateAgenda: (swapId, payload) =>
    request(`/swaps/${swapId}/agenda`, { method: 'PUT', body: JSON.stringify(payload) }),
  confirmCompletion: (swapId) =>
    request(`/swaps/${swapId}/complete`, { method: 'PUT', body: JSON.stringify({}) }),
  checkGoogleMeet: (swapId) =>
    request(`/swaps/${swapId}/google-meet`, { method: 'POST', body: JSON.stringify({}) }),

  // Wallet & monetization (demo payment environment)
  getWallet: () => request('/wallet'),
  addDemoFunds: (amount) => request('/wallet/demo-fund', { method: 'POST', body: JSON.stringify({ amount }) }),
  buyCredits: (credits) => request('/wallet/buy-credits', { method: 'POST', body: JSON.stringify({ credits }) }),
  activatePremium: () => request('/wallet/premium', { method: 'POST', body: JSON.stringify({}) }),

  // Reviews
  getReviews: (userId) => request(`/reviews/${userId}`),
  submitReview: (payload) => request('/reviews', { method: 'POST', body: JSON.stringify(payload) }),

  // Messages & Attachments
  getMessages: (userId) => request(`/messages/${userId}`),
  sendMessage: (payload) => request('/messages', { method: 'POST', body: JSON.stringify(payload) }),
  uploadAttachment: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/messages/upload', { method: 'POST', body: formData, timeoutMs: UPLOAD_TIMEOUT_MS });
  },
  deleteOrphanUpload: (fileName) =>
    request(`/messages/upload/${encodeURIComponent(fileName)}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: (userId) => request(`/notifications/${userId}`),
  markNotificationRead: (notifId) =>
    request(`/notifications/${notifId}/read`, { method: 'PUT' }),
  markAllNotificationsRead: (userId) =>
    request(`/notifications/read-all/${userId}`, { method: 'PUT' })
};
