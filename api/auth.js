import { authConfigured, authenticate, clearSession, createSession, getSession } from './_auth.js';

export default async function handler(req, res) {
  if (!authConfigured()) return res.status(503).json({ error: 'Konfigurasi kredensial dan SESSION_SECRET belum lengkap' });
  if (req.method === 'GET') return res.json({ user: getSession(req) });
  if (req.method === 'POST') {
    const account = authenticate(String(req.body?.username || ''), String(req.body?.password || ''));
    if (!account) return res.status(401).json({ error: 'Username atau password salah' });
    createSession(res, account);
    return res.json({ user: { username: account.username, role: account.role } });
  }
  if (req.method === 'DELETE') {
    clearSession(res);
    return res.json({ ok: true });
  }
  return res.status(405).end();
}
