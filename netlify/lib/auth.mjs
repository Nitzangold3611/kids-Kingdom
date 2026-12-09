// Staff session, signed cookie (HMAC-SHA256). Same scheme as Parco.
//   admin    – Netlify Identity: every manager is invited by e-mail and picks their own password
//              (ADMIN_PASSWORD, if still set, is an emergency fallback)
//   register – REGISTER_PASSWORD: the register screen (/register), punch cards only
import crypto from 'node:crypto';

const COOKIE = 'kk_admin';
const MAX_AGE = 7 * 24 * 60 * 60; // a week, so the admin is not logged out in the middle of work

const env = (k) => (globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? '').trim();

function secret() {
  const s = env('SESSION_SECRET') || env('ADMIN_PASSWORD');
  if (!s) throw new Error('ADMIN_PASSWORD is not configured');
  return crypto.createHash('sha256').update('kk-session:' + s).digest();
}
const b64u = (buf) => Buffer.from(buf).toString('base64url');

function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  return `${body}.${b64u(crypto.createHmac('sha256', secret()).update(body).digest())}`;
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const a = Buffer.from(mac);
  const b = Buffer.from(b64u(crypto.createHmac('sha256', secret()).update(body).digest()));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() / 1000 ? p : null;
  } catch {
    return null;
  }
}
const same = (given, real) => {
  if (!real || typeof given !== 'string') return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(given).digest(), crypto.createHash('sha256').update(real).digest());
};

export function checkPassword(given) {
  if (same(given, env('ADMIN_PASSWORD'))) return 'admin';
  if (same(given, env('REGISTER_PASSWORD'))) return 'register';
  return null;
}

/**
 * An Identity access token → the manager's e-mail, checked with the site's own Identity service.
 * Only users who were invited (or were given the "admin" role in Netlify) get in – an open sign-up is never enough.
 */
export async function identityUser(origin, token, fetchImpl = fetch) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 4000) return null;
  try {
    const res = await fetchImpl(`${origin}/.netlify/identity/user`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const u = await res.json();
    const roles = u?.app_metadata?.roles || [];
    if (!u?.email || !u.confirmed_at) return null;
    if (!u.invited_at && !roles.includes('admin')) return null;
    return { email: String(u.email).toLowerCase() };
  } catch {
    return null;
  }
}

export function sessionCookie(req, role = 'admin', email = '') {
  const maxAge = role === 'register' ? 30 * 24 * 60 * 60 : MAX_AGE; // the register phone stays logged in
  const token = sign({ role, ...(email ? { email } : {}), exp: Math.floor(Date.now() / 1000) + maxAge });
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}
export const clearCookie = () => `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;

export function getSession(req) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  try {
    return m ? verify(m[1]) : null;
  } catch {
    return null;
  }
}
export const isConfigured = () => !!(env('SESSION_SECRET') || env('ADMIN_PASSWORD'));
export const getEnvVar = env;
