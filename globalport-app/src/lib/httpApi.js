/* Talks to the Spring Boot backend. Used when VITE_API_URL is set at build time. */
// "/" means the API is on the same address as the website.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN = 'gp_token';
const token = () => sessionStorage.getItem(TOKEN);

async function call(path, { method = 'GET', body, form, blob } = {}) {
  const headers = {};
  if (token()) headers.Authorization = `Bearer ${token()}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}/api${path}`, { method, headers, body: form || (body && JSON.stringify(body)) });
  if (res.status === 401) sessionStorage.removeItem(TOKEN);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || 'Request failed.');
  if (blob) return res.blob();
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const auth = async (path, body) => {
  const { token: t, user } = await call(path, { method: 'POST', body });
  sessionStorage.setItem(TOKEN, t);
  return user;
};

export const httpApi = {
  demo: false,
  hasOwner: async () => true,
  me: async () => (token() ? call('/me').catch(() => null) : null),
  register: d => auth('/auth/register', d),
  login: (email, password) => auth('/auth/login', { email, password }),
  logout: async () => sessionStorage.removeItem(TOKEN),
  saveProfile: profile => call('/me/profile', { method: 'PUT', body: profile }),
  saveFile: file => { const form = new FormData(); form.append('file', file); return call('/files', { method: 'POST', form }); },
  loadFile: id => call(`/files/${id}`, { blob: true }).catch(() => null),
  deleteFile: id => call(`/files/${id}`, { method: 'DELETE' }).catch(() => {}),
  submitVerification: d => call('/recruiter/verification', { method: 'POST', body: d }),
  publicInfo: () => call('/public'),
  postJob: job => call('/recruiter/jobs', { method: 'POST', body: job }),
  removeJob: id => call(`/jobs/${id}`, { method: 'DELETE' }),
  apply: jobId => call(`/candidate/applications/${jobId}`, { method: 'POST' }),
  withdraw: jobId => call(`/candidate/applications/${jobId}`, { method: 'DELETE' }),
  myApplications: () => call('/candidate/applications'),
  recruiterData: () => call('/recruiter/dashboard'),
  setStatus: (id, status, interview) => call(`/recruiter/applications/${id}`, { method: 'PUT', body: { status, interview } }),
  checkout: (planId, method) => call('/payments/checkout', { method: 'POST', body: { planId, method } }),
  myPayments: () => call('/payments'),
  adminData: () => call('/admin/dashboard'),
  aiReview: id => call(`/admin/recruiters/${id}/ai-review`, { method: 'POST' }),
  decide: (id, status, note) => call(`/admin/recruiters/${id}/decision`, { method: 'PUT', body: { status, note } }),
  suspend: (id, suspended) => call(`/admin/users/${id}/suspended`, { method: 'PUT', body: { suspended } }),
  announce: text => call('/admin/announcement', { method: 'PUT', body: { text } }),
};
