// Customer club (מועדון לקוחות) – one JSON per member, per environment. Same model as Parco's club.
// Members join on /club or in the footer form; the admin sends them newsletters and can open a punch card for them.
import crypto from 'node:crypto';
import { dataStore } from './store.mjs';

export const clubConsent = (name = 'ממלכת הילדים') =>
  `אני רוצה לקבל מבצעים והטבות מ${name} במייל ומאשר/ת שמלאו לי 18. אפשר להסיר את עצמי בכל עת.`;
export const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const PREFIX = 'club/';
const idOf = (email) => crypto.createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex').slice(0, 24);

/** Add or re-activate a member; the consent text, time and source are recorded (spam law). */
export async function joinClub({ name, email, phone = '', childBirthday = '', source, lang = 'he' }, { ip = '', siteName } = {}) {
  const s = dataStore();
  const id = idOf(email);
  const now = new Date().toISOString();
  const prev = await s.get(PREFIX + id, { type: 'json' });
  const member = {
    ...(prev || { joinedAt: now }),
    id,
    name,
    email: email.trim().toLowerCase(),
    phone: phone || prev?.phone || '',
    childBirthday: childBirthday || prev?.childBirthday || '',
    status: 'active',
    lang,
    source: prev?.status === 'active' ? prev.source : source,
    consent: [...(prev?.consent || []), { at: now, source, text: clubConsent(siteName), ip }].slice(-10),
    updatedAt: now,
  };
  if (prev?.status !== 'active') member.joinedAt = now;
  await s.setJSON(PREFIX + id, member);
  return { member, existed: prev?.status === 'active' };
}

export async function getMemberById(id) {
  if (!/^[a-f0-9]{24}$/.test(String(id))) return null;
  return dataStore().get(PREFIX + id, { type: 'json' });
}

async function update(id, fn) {
  const s = dataStore();
  const m = await getMemberById(id);
  if (!m) return null;
  fn(m);
  m.updatedAt = new Date().toISOString();
  await s.setJSON(PREFIX + id, m);
  return m;
}
export const setMemberPhone = (id, phone) => update(id, (m) => { m.phone = phone; });
export const setMemberStatus = (id, status) => update(id, (m) => { m.status = status; if (status === 'removed') m.removedAt = m.updatedAt || new Date().toISOString(); });

export async function listMembers() {
  const s = dataStore();
  const { blobs } = await s.list({ prefix: PREFIX });
  const all = await Promise.all(blobs.map((b) => s.get(b.key, { type: 'json' })));
  return all.filter(Boolean).sort((a, b) => (a.joinedAt < b.joinedAt ? 1 : -1));
}

/** Full deletion (a privacy request). */
export async function deleteMember(id) {
  if (/^[a-f0-9]{24}$/.test(String(id))) await dataStore().delete(PREFIX + id);
}
