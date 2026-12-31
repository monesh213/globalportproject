/* global process */
/* Server-side Gemini proxy (Vercel function, also used by `npm run dev`).
   The API key is read from GEMINI_API_KEY here and is never sent to the browser. */
const SYSTEM = "You are the assistant inside GlobalPort, a job portal. Help with job searching, resumes, interviews and using the site. Keep answers short and practical. Say when you are not sure. You cannot see the user's account or change anything.";

// Best effort only: each server instance counts on its own.
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 10 * 60 * 1000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > 20;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { message: 'Use POST.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 503, { message: 'The assistant is not set up yet (GEMINI_API_KEY is missing on the server).' });
  if (tooMany(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0])) {
    return send(res, 429, { message: 'Too many messages. Please wait a few minutes.' });
  }

  let messages;
  try {
    // Vercel gives a parsed body; the Vite dev server gives a stream.
    let body = req.body;
    if (body === undefined) {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 200000) return send(res, 413, { message: 'Message is too long.' });
      }
      body = JSON.parse(raw);
    } else if (typeof body === 'string') body = JSON.parse(body);
    messages = body.messages;
  } catch {
    return send(res, 400, { message: 'Bad request.' });
  }
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 12
    && messages.every(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim() && m.content.length <= 4000);
  if (!valid) return send(res, 400, { message: 'Bad request.' });

  const model = process.env.GEMINI_MODEL || 'gemini-helium';
  try {
    const reply = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      }),
      signal: AbortSignal.timeout(55000),
    });
    if (reply.status === 429) return send(res, 429, { message: 'The free AI limit is used up for now. Try again later.' });
    if (!reply.ok) {
      console.error('Gemini error', reply.status, (await reply.text()).slice(0, 500));
      return send(res, 502, { message: `Gemini returned an error (${reply.status}).` });
    }
    const data = await reply.json();
    const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
    if (!text) return send(res, 502, { message: 'The model gave no answer. Please try again.' });
    return send(res, 200, { reply: text });
  } catch (e) {
    console.error('Gemini request failed', e.message);
    return send(res, 502, { message: 'Gemini could not be reached. Please try again.' });
  }
}
