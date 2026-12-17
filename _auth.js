import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'bucket_session';
const MAX_AGE = 8 * 60 * 60;
const SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-development-secret-change-before-deploy');
const REQUIRED_ENV = ['ADMIN_USERNAME', 'ADMIN_PASSWORD', 'USER_USERNAME', 'USER_PASSWORD', 'SESSION_SECRET'];

export function authConfigured() {
  return process.env.NODE_ENV !== 'production' || REQUIRED_ENV.every(name => Boolean(process.env[name]));
}

function safeEqual(left, right) {
  const a = createHmac('sha256', 'credential-check').update(String(left)).digest();
  const b = createHmac('sha256', 'credential-check').update(String(right)).digest();
  return timingSafeEqual(a, b);
}

function sign(value) {
  return createHmac('sha256', SECRET).update(value).digest('base64url');
}

function cookieOptions(maxAge) {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

export function authenticate(username, password) {
  const accounts = [
    { username: process.env.ADMIN_USERNAME || 'admin', password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin' },
    { username: process.env.USER_USERNAME || 'user', password: process.env.USER_PASSWORD || 'user123', role: 'user' }
  ];
  return accounts.find(account => safeEqual(username, account.username) && safeEqual(password, account.password)) || null;
}

export function createSession(res, account) {
  const value = Buffer.from(JSON.stringify({ username: account.username, role: account.role, exp: Math.floor(Date.now() / 1000) + MAX_AGE })).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${value}.${sign(value)}; ${cookieOptions(MAX_AGE)}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieOptions(0)}`);
}

export function getSession(req) {
  if (!SECRET) return null;
  const raw = String(req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const [value, signature] = raw.split('.');
  if (!value || !signature) return null;
  const expected = sign(value);
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;
  try {
    const session = JSON.parse(Buffer.from(value, 'base64url').toString());
    if (session.exp <= Math.floor(Date.now() / 1000) || !['admin', 'user'].includes(session.role)) return null;
    return { username: String(session.username), role: session.role };
  } catch { return null; }
}

export function requireSession(req, res, role) {
  const session = getSession(req);
  if (!session) {
    res.status(401).json({ error: 'Silakan login terlebih dahulu' });
    return null;
  }
  if (role && session.role !== role) {
    res.status(403).json({ error: 'Akses hanya untuk admin' });
    return null;
  }
  return session;
}
