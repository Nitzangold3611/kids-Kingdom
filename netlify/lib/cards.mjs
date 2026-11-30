// Digital punch cards – prepaid entries (buy 10 / 20 entries at the counter, each visit uses some).
// Same storage scheme as Parco, per environment:
//   cards/<token>        – the card
//   cards-phone/<phone>  – token (one card per phone; buying again adds entries to it)
//   cards-short/<number> – token (short number to type at the register)
import crypto from 'node:crypto';
import { dataStore } from './store.mjs';

const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newToken = () => [...crypto.randomBytes(16)].map((b) => ALPHABET[b % ALPHABET.length]).join('');
export const TOKEN_RE = /^[a-zA-Z0-9]{16}$/;
/** Any common way of typing an Israeli number → 05XXXXXXXX (050-1234567, +972 50…, 972501234567, 00972…). */
export function cleanPhone(p) {
  let d = String(p || '').replace(/[^\d]/g, '');
  if (d.startsWith('00972')) d = d.slice(2);
  if (d.startsWith('9720')) d = d.slice(3);
  else if (d.startsWith('972')) d = '0' + d.slice(3);
  return d;
}
const UNDO_MS = 15 * 60e3;

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
function addMonths(iso, months) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}
export const isExpired = (card) => !!card.expires && card.expires < today();

export async function getCard(token) {
  if (!TOKEN_RE.test(token || '')) return null;
  return dataStore().get(`cards/${token}`, { type: 'json' });
}
export async function findCard({ phone, short }) {
  const s = dataStore();
  let token = null;
  if (phone) token = await s.get(`cards-phone/${cleanPhone(phone)}`);
  else if (short) token = await s.get(`cards-short/${String(short).replace(/\D/g, '')}`);
  return token ? getCard(token) : null;
}
const save = (card) => dataStore().setJSON(`cards/${card.token}`, card);

function push(card, entry) {
  card.history.push({ at: new Date().toISOString(), ...entry });
  if (card.history.length > 300) card.history = card.history.slice(-300);
}

/** Load a purchased card type (entries + validity) onto a card. */
function applyLoad(card, type, by) {
  card.remaining += type.entries;
  card.total += type.entries;
  const until = addMonths(today(), Number(type.validMonths) || 6);
  if (!card.expires || isExpired(card) || until > card.expires) card.expires = until;
  push(card, { type: 'load', n: type.entries, typeName: type.name, by });
}

/** New customer + first purchase. If the phone already has a card, the entries are added to it. */
export async function openCard({ name, phone }, type, by) {
  const s = dataStore();
  const ph = cleanPhone(phone);
  const existing = await findCard({ phone: ph });
  if (existing) {
    if (name && !existing.name) existing.name = name;
    applyLoad(existing, type, by);
    await save(existing);
    return { card: existing, existed: true };
  }
  let short;
  for (let i = 0; i < 20; i++) {
    short = String(1000 + crypto.randomInt(9000 * (i < 10 ? 1 : 10)));
    if (!(await s.get(`cards-short/${short}`))) break;
  }
  const now = new Date().toISOString();
  const card = { token: newToken(), short, name, phone: ph, remaining: 0, total: 0, expires: null, createdAt: now, lastVisit: null, history: [{ at: now, type: 'open', n: 0, by }] };
  applyLoad(card, type, by);
  await save(card);
  await s.set(`cards-phone/${ph}`, card.token);
  await s.set(`cards-short/${short}`, card.token);
  return { card, existed: false };
}

export async function loadEntries(card, type, by) {
  applyLoad(card, type, by);
  await save(card);
  return { card };
}

/** Use n entries (n children entering). */
export async function useEntries(card, n, by) {
  n = Math.floor(Number(n));
  if (!(n >= 1 && n <= 10)) return { error: 'מספר כניסות לא תקין' };
  if (isExpired(card)) return { error: 'תוקף הכרטיסייה פג – אפשר לטעון כרטיסייה חדשה' };
  if (card.remaining < n) return { error: `נשארו רק ${card.remaining} כניסות` };
  card.remaining -= n;
  card.lastVisit = new Date().toISOString();
  push(card, { type: 'use', n, by });
  await save(card);
  return { card };
}

/** Undo the last entry use / load made in the last 15 minutes. */
export async function undoLast(card, by) {
  const last = [...card.history].reverse().find((h) => ['use', 'load'].includes(h.type) && !h.undone);
  if (!last || Date.now() - Date.parse(last.at) > UNDO_MS) return { error: 'אין פעולה לביטול (אפשר לבטל רק בתוך 15 דקות)' };
  if (last.type === 'use') card.remaining += last.n;
  else {
    if (card.remaining < last.n) return { error: 'כבר נוצלו כניסות מהטעינה הזו – תקנו ידנית בניהול' };
    card.remaining -= last.n;
    card.total -= last.n;
  }
  last.undone = true;
  push(card, { type: 'undo', n: last.n, of: last.type, by });
  await save(card);
  return { card };
}

/** Manual fix from the admin: set remaining entries / expiry, with a note. */
export async function adjust(card, { remaining, expires, note }, by) {
  if (Number.isInteger(remaining) && remaining >= 0) card.remaining = remaining;
  if (expires === '' || /^\d{4}-\d{2}-\d{2}$/.test(expires || '')) card.expires = expires || null;
  push(card, { type: 'adjust', n: 0, note: String(note || '').slice(0, 200), by });
  await save(card);
  return { card };
}

export async function listCards() {
  const s = dataStore();
  const { blobs } = await s.list({ prefix: 'cards/' });
  const all = await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' })));
  return all.filter(Boolean).sort((a, b) => ((a.lastVisit || a.createdAt) < (b.lastVisit || b.createdAt) ? 1 : -1));
}

export async function deleteCard(card) {
  const s = dataStore();
  await Promise.all([s.delete(`cards/${card.token}`), s.delete(`cards-phone/${card.phone}`), s.delete(`cards-short/${card.short}`)]);
}

/** What the customer sees (no phone, short history). */
export function publicCard(card) {
  return {
    name: card.name,
    short: card.short,
    remaining: card.remaining,
    total: card.total,
    expires: card.expires,
    expired: isExpired(card),
    history: card.history.filter((h) => ['use', 'load'].includes(h.type) && !h.undone).slice(-15).reverse().map((h) => ({ at: h.at, type: h.type, n: h.n, typeName: h.typeName })),
  };
}

/** What the register sees. */
export function staffCard(card) {
  const lastAction = [...card.history].reverse().find((h) => ['use', 'load'].includes(h.type) && !h.undone);
  return { ...card, expired: isExpired(card), canUndo: !!lastAction && Date.now() - Date.parse(lastAction.at) < UNDO_MS, history: card.history.slice(-20).reverse() };
}
