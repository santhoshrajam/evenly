import axios from 'axios';

const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'evenly-token';

/** Only the session token lives in localStorage – all financial data comes from the API. */
export const tokenStore = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
  },
  set(t) {
    try { localStorage.setItem(TOKEN_KEY, t); } catch (e) { /* private mode */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ }
  },
};

export const api = axios.create({ baseURL: `${API_ORIGIN}/api`, timeout: 90000 }); // long enough for the free server to wake up

api.interceptors.request.use((cfg) => {
  const t = tokenStore.get();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

/**
 * The free server sleeps when nobody uses it and needs about a minute to wake. Until then every answer is the host's
 * loading page, not our data. Wait and ask again, so people see Evenly's own screens instead of errors.
 * Nothing is ever sent twice: a request answered by the loading page never reached Evenly.
 */
const isLoadingPage = (r) => !!r && r.config.responseType !== 'blob' && /text\/html/.test(String(r.headers && r.headers['content-type']));
const WAKE_LIMIT_MS = 120000;
let waking = false;
const tellWaking = (v) => { if (v !== waking) { waking = v; window.dispatchEvent(new CustomEvent('evenly-waking', { detail: v })); } };
const askAgain = (cfg) => {
  clearTimeout(cfg.slowTimer);
  const since = cfg.wakeSince || Date.now();
  if (Date.now() - since > WAKE_LIMIT_MS) { tellWaking(false); return null; }
  tellWaking(true);
  return new Promise((ok) => { setTimeout(ok, 3000); }).then(() => api({ ...cfg, wakeSince: since }));
};
// Some answers are held back while the server wakes: say so after 5 quiet seconds (photo and AI uploads show their own progress)
api.interceptors.request.use((cfg) => {
  if (!(cfg.data instanceof FormData)) cfg.slowTimer = setTimeout(() => tellWaking(true), 5000);
  return cfg;
});
api.interceptors.response.use(
  (r) => {
    if (isLoadingPage(r)) return askAgain(r.config) || Promise.reject(new Error('Evenly is taking too long to start. Please try again.'));
    clearTimeout(r.config.slowTimer);
    tellWaking(false);
    return r;
  },
  (err) => {
    if (err.config) clearTimeout(err.config.slowTimer);
    if (!(err.response && isLoadingPage(err.response))) tellWaking(false);
    if (err.response && isLoadingPage(err.response)) { const again = askAgain(err.config); if (again) return again; }
    return Promise.reject(err);
  }
);

let unauthorizedHandler = null;
export const setUnauthorizedHandler = (fn) => { unauthorizedHandler = fn; };
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response && err.response.status === 401 && unauthorizedHandler && !String(err.config && err.config.url).startsWith('/auth/otp')) unauthorizedHandler();
    return Promise.reject(err);
  }
);

export function errMsg(e, fallback = 'Something went wrong. Please try again.') {
  if (e && e.response && e.response.data && e.response.data.error) return e.response.data.error.message;
  if (e && e.request && !e.response) return 'Network error – check your connection and try again.';
  return (e && e.message) || fallback;
}
export const errCode = (e) => e && e.response && e.response.data && e.response.data.error && e.response.data.error.code;
export const errDetails = (e) => e && e.response && e.response.data && e.response.data.error && e.response.data.error.details;

/** Absolute URL for files served by the API (avatars) */
export const assetUrl = (p) => (!p ? null : /^https?:/.test(p) ? p : `${API_ORIGIN}${p}`);
export const socketOrigin = () => API_ORIGIN || undefined;

const d = (p) => p.then((r) => r.data);

function multipart(data, files) {
  if (!files || !files.length) return data;
  const fd = new FormData();
  fd.append('data', JSON.stringify(data));
  files.forEach((f) => fd.append('attachments', f));
  return fd;
}

export const Auth = {
  providers: () => d(api.get('/auth/providers')),
  requestOtp: (phone, mode) => d(api.post('/auth/otp/request', { phone, mode })),
  verifyOtp: (phone, otp, mode) => d(api.post('/auth/otp/verify', { phone, otp, mode })),
  google: (credential) => d(api.post('/auth/google', { credential })),
  apple: (idToken, name) => d(api.post('/auth/apple', { idToken, name })),
  me: () => d(api.get('/auth/me')),
};

export const Users = {
  update: (body) => d(api.patch('/users/me', body)),
  avatar: (file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return d(api.post('/users/me/avatar', fd));
  },
  removeAvatar: () => d(api.delete('/users/me/avatar')),
  onboarding: (completed) => d(api.patch('/users/me/onboarding', { completed })),
  tour: (completed) => d(api.patch('/users/me/tour', { completed })),
  dashboard: () => d(api.get('/users/me/dashboard')),
  exportData: (format) => api.get(`/users/me/export?format=${format}`, { responseType: 'blob' }),
  remove: (reason) => d(api.delete('/users/me', { data: { reason } })),
  contacts: () => d(api.get('/users/contacts')),
};

export const Prefs = {
  get: () => d(api.get('/preferences')),
  update: (body) => d(api.patch('/preferences', body)),
};

export const Groups = {
  list: () => d(api.get('/groups')),
  create: (body) => d(api.post('/groups', body)),
  get: (id) => d(api.get(`/groups/${id}`)),
  update: (id, body) => d(api.patch(`/groups/${id}`, body)),
  addMember: (id, body) => d(api.post(`/groups/${id}/members`, body)),
  removeMember: (id, userId) => d(api.delete(`/groups/${id}/members/${userId}`)),
  pin: (id, pinned) => d(api.put(`/groups/${id}/pin`, { pinned })),
  tracker: (id) => d(api.get(`/groups/${id}/tracker`)),
  summary: (id) => d(api.get(`/groups/${id}/settlement-summary`)),
  autoReminder: (id) => d(api.get(`/groups/${id}/auto-reminder`)),
  saveAutoReminder: (id, body) => d(api.put(`/groups/${id}/auto-reminder`, body)),
  invite: (code) => d(api.get(`/groups/invite/${code}`)),
  join: (code) => d(api.post(`/groups/join/${code}`)),
};

export const Expenses = {
  create: (data, files) => d(api.post('/expenses', multipart(data, files))),
  get: (id, forEdit) => d(api.get(`/expenses/${id}`, { params: forEdit ? { edit: 1 } : {} })),
  update: (id, data, files) => d(api.put(`/expenses/${id}`, multipart(data, files))),
  correct: (id, data, files) => d(api.post(`/expenses/${id}/correction`, multipart(data, files))),
  remove: (id, reason) => d(api.delete(`/expenses/${id}`, { data: { reason } })),
  audit: (id) => d(api.get(`/expenses/${id}/audit`)),
  attachment: (id, attId) => api.get(`/expenses/${id}/attachments/${attId}`, { responseType: 'blob' }).then((r) => r.data),
};

export const Payments = {
  balances: () => d(api.get('/balances')),
  intent: (body) => d(api.post('/payments/intent', body)),
  cash: (body) => d(api.post('/payments/cash', body)),
  get: (id) => d(api.get(`/payments/${id}`)),
  submit: (id, utr) => d(api.post(`/payments/${id}/submit`, { utr })),
  confirm: (id) => d(api.post(`/payments/${id}/confirm`)),
  dispute: (id, reason) => d(api.post(`/payments/${id}/dispute`, { reason })),
  resolve: (id, amount, note) => d(api.post(`/payments/${id}/resolve`, { amount, note })),
  resubmit: (id, body) => d(api.post(`/payments/${id}/resubmit`, body)),
  cancel: (id) => d(api.post(`/payments/${id}/cancel`)),
};

export const Activity = { list: () => d(api.get('/activity')) };
export const Rewards = { get: () => d(api.get('/rewards')) };
export const Notifications = {
  list: () => d(api.get('/notifications')),
  read: (id) => d(api.post(`/notifications/${id}/read`)),
  readAll: () => d(api.post('/notifications/read-all')),
};
export const Chats = {
  list: () => d(api.get('/chats')),
  direct: (userId) => d(api.post('/chats/direct', { userId })),
  messages: (id, before) => d(api.get(`/chats/${id}/messages`, { params: before ? { before } : {} })),
  send: (id, text) => d(api.post(`/chats/${id}/messages`, { text })),
  pin: (id, pinned) => d(api.put(`/chats/${id}/pin`, { pinned })),
};
export const Reminders = {
  get: () => d(api.get('/reminders')),
  save: (body) => d(api.post('/reminders', body)),
  sendNow: (body) => d(api.post('/reminders/send', body)),
  remove: (id) => d(api.delete(`/reminders/${id}`)),
};
export const Insights = {
  scoreboard: () => d(api.get('/insights/scoreboard')),
  spending: (month) => d(api.get('/insights/spending', { params: month ? { month } : {} })),
  tripPack: (groupId, action) => d(api.post('/insights/trip-pack', { groupId, action })),
};
export const Ocr = {
  /** AI bill reader: photo and/or a sentence about who had what */
  ai: (groupId, sentence, file) => {
    const fd = new FormData();
    fd.append('data', JSON.stringify({ groupId, sentence }));
    if (file) fd.append('receipt', file);
    return d(api.post('/uploads/ai/bill', fd, { timeout: 90000 }));
  },
  status: () => d(api.get('/uploads/ocr/status')),
  scan: (file) => {
    const fd = new FormData();
    fd.append('receipt', file);
    return d(api.post('/uploads/ocr/scan', fd, { timeout: 120000 }));
  },
};
