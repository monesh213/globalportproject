/* Chat assistant powered by Gemini. The key stays on a server, never in this file.
   With the Spring backend (VITE_API_URL) requests go to it (signed-in users only).
   Without it, they go to /api/assistant (Vercel function, or the dev server). */
const API = import.meta.env.VITE_API_URL;

export async function askAssistant(history) {
  const messages = history.slice(-12).map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  const headers = { 'Content-Type': 'application/json' };
  if (API) {
    const token = sessionStorage.getItem('gp_token');
    if (!token) throw new Error('Please sign in to use the assistant.');
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${(API || '').replace(/\/$/, '')}/api/assistant`, { method: 'POST', headers, body: JSON.stringify({ messages }) })
    .catch(() => { throw new Error('The server could not be reached.'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.reply) throw new Error(data.message || 'The assistant is not available on this copy of the site.');
  return data.reply;
}
