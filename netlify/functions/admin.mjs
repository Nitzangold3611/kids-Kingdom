// /api/admin/* – staff API. Same structure as Parco: password login → signed cookie with a role.
//   admin    – everything
//   register – the register screen only (punch cards)
import { checkPassword, sessionCookie, clearCookie, getSession, isConfigured } from '../lib/auth.mjs';
import { loadContent, saveContent, imageStore, dataStore, setEnvFromContext, getEnv } from '../lib/store.mjs';
import { validateContent } from '../lib/validate.mjs';
import { listInquiries, updateInquiry, deleteInquiry, STATUS } from '../lib/inquiries.mjs';
import { listBookings, saveBooking, deleteBooking, getBlocks, setBlock, availability, BOOKING_STATUS } from '../lib/bookings.mjs';
import { listMembers, setMemberStatus, deleteMember, getMemberById, setMemberPhone, joinClub, EMAIL } from '../lib/club.mjs';
import { mailEnabled, sendNewsletter, sendCardMail, sendWelcome } from '../lib/newsletter.mjs';
import { translateTexts, translateEnabled } from '../lib/translate.mjs';
import { getCard, findCard, openCard, renewCard, useEntries, undoLast, cancelUse, adjust, listCards, deleteCard, staffCard, cleanPhone } from '../lib/cards.mjs';

const MAX_IMAGE = 5 * 1024 * 1024;
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const FAIL_WINDOW = 15 * 60 * 1000;
const FAIL_LIMIT = 10;

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tooManyFails(ip) {
  const key = `login-fails/${ip.replace(/[^a-zA-Z0-9.:]/g, '_')}`;
  const list = ((await dataStore().get(key, { type: 'json' })) || []).filter((t) => t > Date.now() - FAIL_WINDOW);
  return { key, list, blocked: list.length >= FAIL_LIMIT };
}
const sameOrigin = (req) => {
  const origin = req.headers.get('origin');
  return !origin || origin === new URL(req.url).origin;
};

export default async (req, context) => {
  setEnvFromContext(context);
  const route = new URL(req.url).pathname.replace(/^\/api\/admin\/?/, '');
  const method = req.method;

  if (!isConfigured()) return json({ error: 'לא הוגדרה סיסמת ניהול (ADMIN_PASSWORD) ב-Netlify' }, 500);
  if (method !== 'GET' && !sameOrigin(req)) return json({ error: 'בקשה נחסמה' }, 403);

  if (route === 'login' && method === 'POST') {
    const fails = await tooManyFails(context.ip || 'unknown');
    if (fails.blocked) return json({ error: 'יותר מדי ניסיונות. נסו שוב בעוד 15 דקות.' }, 429);
    const body = await req.json().catch(() => ({}));
    const role = checkPassword(body.password);
    // the admin password works everywhere; the register password only on the register screen
    if (!role || (role !== 'admin' && body.screen !== role)) {
      await dataStore().setJSON(fails.key, [...fails.list, Date.now()]);
      await sleep(700);
      return json({ error: 'סיסמה שגויה' }, 401);
    }
    return json({ ok: true, role }, 200, { 'Set-Cookie': sessionCookie(req, role) });
  }
  if (route === 'logout' && method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });

  const session = getSession(req);
  if (!session) return json({ error: 'נדרשת התחברות' }, 401);
  if (route === 'me' && method === 'GET') return json({ role: session.role, email: session.email || '', env: getEnv(), ai: translateEnabled() });

  const allowed = session.role === 'admin' || (session.role === 'register' && /^register\/.+$/.test(route));
  if (!allowed) return json({ error: 'אין הרשאה' }, 403);

  if (route.startsWith('register/')) return registerRoute(route.slice(9), req, method, session.role);

  // ---------- content ----------
  if (route === 'content' && method === 'GET') return json(await loadContent());
  if (route === 'content' && method === 'PUT') {
    const body = await req.json().catch(() => null);
    if (!body?.content) return json({ error: 'בקשה לא תקינה' }, 400);
    const current = await loadContent();
    if (body.baseVersion !== current.version) return json({ error: 'מישהו אחר שמר שינויים בינתיים. רעננו את הדף כדי לראות את הגרסה העדכנית.', conflict: true }, 409);
    const next = body.content;
    const errors = validateContent(next);
    if (errors.length) return json({ error: 'יש שדות שצריך לתקן', errors }, 422);
    next.version = current.version + 1;
    next.updatedAt = new Date().toISOString();
    next.updatedBy = session.email || 'סיסמת מנהל';
    delete next.sample;
    await saveContent(next);
    return json({ ok: true, version: next.version });
  }

  // dev only: copy the real site's content into the dev environment
  if (route === 'copy-from-production' && method === 'POST') {
    if (getEnv() === 'production') return json({ error: 'אפשר רק בסביבת הבדיקות (dev)' }, 400);
    const prod = await loadContent('production');
    const current = await loadContent();
    const copy = { ...structuredClone(prod), version: current.version + 1, updatedAt: new Date().toISOString() };
    delete copy.sample;
    await saveContent(copy);
    return json({ ok: true, version: copy.version });
  }

  // AI translation of admin texts (Hebrew → English / Russian) – the staff reviews and saves
  if (route === 'translate' && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const r = await translateTexts(b.lang, b.texts);
    return r.error ? json({ error: r.error }, r.status || 502) : json({ translations: r.translations });
  }

  if (route === 'upload' && method === 'POST') {
    const type = (req.headers.get('content-type') || '').split(';')[0].trim();
    const ext = IMAGE_TYPES[type];
    if (!ext) return json({ error: 'אפשר להעלות רק JPG, PNG או WebP' }, 415);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength) return json({ error: 'הקובץ ריק' }, 400);
    if (buf.byteLength > MAX_IMAGE) return json({ error: 'התמונה גדולה מדי (עד 5MB)' }, 413);
    const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    await imageStore().set(key, buf, { metadata: { contentType: type, uploadedAt: new Date().toISOString() } });
    return json({ url: `/img/${key}` });
  }

  // ---------- inquiries ----------
  if (route === 'inquiries' && method === 'GET') return json({ inquiries: await listInquiries(), status: STATUS });
  const im = route.match(/^inquiries\/([a-f0-9]{16})$/);
  if (im && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const inq = await updateInquiry(im[1], { status: b.status, note: b.note });
    return inq ? json({ inquiry: inq }) : json({ error: 'לא נמצא' }, 404);
  }
  if (im && method === 'DELETE') return (await deleteInquiry(im[1])) ? json({ ok: true }) : json({ error: 'לא נמצא' }, 404);

  // ---------- event calendar ----------
  if (route === 'calendar' && method === 'GET') {
    const u = new URL(req.url).searchParams;
    const from = u.get('from') || '';
    const to = u.get('to') || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return json({ error: 'טווח תאריכים לא תקין' }, 400);
    const content = await loadContent();
    const [bookings, blocks, avail] = await Promise.all([listBookings(from, to), getBlocks(), availability(content, from, to)]);
    return json({ bookings, blocks: blocks.filter((b) => b.date >= from && b.date <= to), days: avail.days, status: BOOKING_STATUS });
  }
  if (route === 'calendar/blocks' && method === 'GET') {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
    return json({ blocks: (await getBlocks()).filter((b) => b.date >= today) });
  }
  if (route === 'calendar/block' && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    try {
      return json({ blocks: await setBlock(String(b.date || ''), !!b.blocked, b.reason, String(b.to || '')) });
    } catch (e) {
      return json({ error: e.message }, 400);
    }
  }
  const bm = route.match(/^bookings(?:\/([a-f0-9]{16}))?$/);
  if (bm && (method === 'POST' || method === 'DELETE')) {
    if (method === 'DELETE') return bm[1] && (await deleteBooking(bm[1])) ? json({ ok: true }) : json({ error: 'לא נמצא' }, 404);
    const b = await req.json().catch(() => ({}));
    const r = await saveBooking(bm[1] || null, b, (await loadContent()).eventTypes, session.role);
    return r.error ? json({ error: r.error }, 422) : json({ booking: r.booking });
  }

  // ---------- punch cards (admin list) ----------
  // ---------- customer club ----------
  if (route === 'club' && method === 'GET') {
    // each member with their punch card (by phone), so the list can open one / create one in place
    const [members, cards] = await Promise.all([listMembers(), listCards()]);
    // the customer's current card = the newest one for that phone
    const byPhone = new Map([...cards].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)).map((c) => [c.phone, c]));
    return json({
      mail: mailEnabled(),
      members: members.map((m) => {
        const c = m.phone && byPhone.get(m.phone);
        return c ? { ...m, card: { token: c.token, short: c.short, remaining: c.remaining, total: c.total, finished: c.remaining <= 0 || (!!c.expires && c.expires < new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' })) } } : m;
      }),
    });
  }
  // newsletter: a test to one address first, then to the selected active members
  if ((route === 'club/newsletter' || route === 'club/newsletter/test') && method === 'POST') {
    if (!mailEnabled()) return json({ error: 'שליחת מיילים לא מחוברת – צריך להגדיר BREVO_API_KEY ו-MAIL_FROM ב-Netlify' }, 409);
    const b = await req.json().catch(() => ({}));
    const nl = { subject: String(b.subject || '').trim().slice(0, 120), text: String(b.text || '').trim().slice(0, 8000), image: /^(\/|https:\/\/)[^\s"'<>]{1,300}$/.test(b.image || '') ? b.image : '' };
    // optional English / Russian versions – members who joined from /en or /ru get them
    for (const l of ['en', 'ru']) {
      const sub = String(b[`subject_${l}`] || '').trim().slice(0, 120);
      const txt = String(b[`text_${l}`] || '').trim().slice(0, 8000);
      if (sub && txt) Object.assign(nl, { [`subject_${l}`]: sub, [`text_${l}`]: txt });
    }
    if (nl.subject.length < 2 || nl.text.length < 2) return json({ error: 'חסרים נושא או תוכן' }, 422);
    const origin = new URL(req.url).origin;
    const { settings } = await loadContent();
    if (route.endsWith('/test')) {
      const email = String(b.email || '').trim().toLowerCase();
      if (!EMAIL.test(email)) return json({ error: 'מייל לבדיקה לא תקין' }, 422);
      const r = await sendNewsletter(nl, [{ id: '', email, name: { en: 'Test', ru: 'Тест' }[b.lang] || 'בדיקה', lang: b.lang }], { settings, origin });
      return r.sent ? json({ ok: true }) : json({ error: r.error }, 502);
    }
    const ids = new Set(Array.isArray(b.ids) ? b.ids : []);
    const to = (await listMembers()).filter((m) => ids.has(m.id) && m.status === 'active' && EMAIL.test(m.email || ''));
    if (!to.length) return json({ error: 'אין נמענים פעילים ברשימה המסומנת' }, 422);
    const r = await sendNewsletter(nl, to, { settings, origin });
    await dataStore().setJSON(`newsletters/${new Date().toISOString()}`, { ...nl, at: new Date().toISOString(), to: to.length, sent: r.sent, failed: r.failed, error: r.error || null }).catch(() => {});
    return r.sent ? json({ sent: r.sent, failed: r.failed, error: r.error }) : json({ error: r.error || 'השליחה נכשלה' }, 502);
  }
  if (route === 'club/newsletters' && method === 'GET') {
    const s = dataStore();
    const { blobs } = await s.list({ prefix: 'newsletters/' });
    const list = await Promise.all(blobs.sort((a, b) => (a.key < b.key ? 1 : -1)).slice(0, 20).map((x) => s.get(x.key, { type: 'json' })));
    return json({ newsletters: list.filter(Boolean) });
  }
  // open a punch card for a club member (type = card type; a phone is required for a card)
  const cc = route.match(/^club\/([a-f0-9]{24})\/card$/);
  if (cc && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    let member = await getMemberById(cc[1]);
    if (!member) return json({ error: 'חבר המועדון לא נמצא' }, 404);
    const type = ((await loadContent()).cardTypes || []).find((t) => t.id === b.typeId && t.active !== false);
    if (!type) return json({ error: 'בחרו סוג כרטיסייה' }, 422);
    if (!member.phone) {
      const phone = cleanPhone(b.phone);
      if (!/^05\d{8}$/.test(phone)) return json({ error: 'לחבר הזה אין נייד במועדון – הוסיפו מספר נייד (10 ספרות, מתחיל ב-05)', needPhone: true }, 422);
      member = await setMemberPhone(member.id, phone);
    }
    const r = await openCard({ name: member.name, phone: member.phone }, type, 'admin');
    if (r.error) return json({ error: r.error }, 409);
    return json({ card: staffCard(r.card), renewed: r.renewed });
  }
  const clm = route.match(/^club\/([a-f0-9]{24})$/);
  if (clm && method === 'DELETE') {
    await deleteMember(clm[1]);
    return json({ ok: true });
  }
  if (clm && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    if (!['active', 'removed'].includes(b.status)) return json({ error: 'סטטוס לא תקין' }, 400);
    const m = await setMemberStatus(clm[1], b.status);
    return m ? json({ member: m }) : json({ error: 'לא נמצא' }, 404);
  }

  if (route === 'cards' && method === 'GET') return json({ cards: (await listCards()).map(staffCard) });
  // a new customer from the admin: open a card, join the club (with the customer's consent) and send the card
  if (route === 'cards/new' && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const name = String(b.name || '').trim().slice(0, 60);
    const phone = cleanPhone(b.phone);
    const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
    const content = await loadContent();
    const type = (content.cardTypes || []).find((t) => t.id === b.typeId && t.active !== false);
    const errors = [];
    if (name.split(/\s+/).filter(Boolean).length < 2) errors.push('שם מלא (פרטי ומשפחה)');
    if (!/^05\d{8}$/.test(phone)) errors.push('מספר נייד תקין (10 ספרות שמתחילות ב-05)');
    if (!EMAIL.test(email)) errors.push('מייל תקין');
    if (!type) errors.push('סוג כרטיסייה');
    if (b.consent !== true) errors.push('אישור הלקוח להצטרף למועדון ולקבל מבצעים במייל');
    if (errors.length) return json({ error: `צריך לתקן: ${errors.join(' · ')}` }, 422);
    const r = await openCard({ name, phone }, type, 'admin');
    if (r.error) return json({ error: r.error, card: r.card ? staffCard(r.card) : null }, 409);
    const origin = new URL(req.url).origin;
    const settings = content.settings || {};
    const { member, existed } = await joinClub({ name, email, phone, source: 'admin-card' }, { ip: '', siteName: settings.name });
    let mail = { skipped: true };
    if (b.sendMail !== false) mail = await sendCardMail({ name, email, card: r.card }, { settings, origin });
    if (!existed) await sendWelcome(member, { settings, club: content.club || {}, origin });
    return json({ card: staffCard(r.card), renewed: r.renewed, member: { id: member.id, existed }, mail });
  }
  const cm = route.match(/^cards\/([a-zA-Z0-9]{16})(\/adjust|\/cancel)?$/);
  if (cm) {
    const card = await getCard(cm[1]);
    if (!card) return json({ error: 'כרטיסייה לא נמצאה' }, 404);
    if (method === 'POST' && cm[2] === '/cancel') {
      const b = await req.json().catch(() => ({}));
      const r = await cancelUse(card, String(b.at || ''), session.email || 'admin', { anyTime: true });
      return r.error ? json({ error: r.error }, 422) : json({ card: staffCard(r.card) });
    }
    if (method === 'DELETE' && !cm[2]) {
      await deleteCard(card);
      return json({ ok: true });
    }
    if (method === 'POST' && cm[2]) {
      const r = await adjust(card, await req.json().catch(() => ({})), 'admin');
      return json({ card: staffCard(r.card) });
    }
  }

  return json({ error: 'לא נמצא' }, 404);
};

export const config = { path: ['/api/admin', '/api/admin/*'] };

// ---------- register screen ----------
async function registerRoute(sub, req, method, by) {
  const content = await loadContent();
  const types = content.cardTypes.filter((t) => t.active);
  const typeById = (id) => types.find((t) => t.id === id);

  if (sub === 'types' && method === 'GET') return json({ types });

  if (sub === 'find' && method === 'GET') {
    const u = new URL(req.url).searchParams;
    const card = u.get('token') ? await getCard(u.get('token')) : await findCard({ phone: u.get('phone'), short: u.get('short') });
    return card ? json({ card: staffCard(card) }) : json({ error: 'לא נמצאה כרטיסייה' }, 404);
  }

  // search by name / part of a name / part of a phone / card number → list of matching cards
  if (sub === 'search' && method === 'GET') {
    const q = String(new URL(req.url).searchParams.get('q') || '').trim().toLowerCase().slice(0, 60);
    const digits = cleanPhone(q);
    if (q.length < 2) return json({ error: 'כתבו לפחות 2 תווים' }, 422);
    const words = q.split(/\s+/).filter(Boolean);
    const hit = (c) =>
      words.every((w) => (c.name || '').toLowerCase().includes(w)) ||
      (digits.length >= 3 && (c.phone.includes(digits) || c.short === digits));
    const cards = (await listCards()).filter(hit).slice(0, 50).map((c) => {
      const v = staffCard(c);
      return { token: c.token, name: c.name, phone: c.phone, short: c.short, remaining: c.remaining, total: c.total, expires: c.expires, expired: v.expired, finished: v.finished, renewed: !!c.renewedTo };
    });
    return json({ cards });
  }

  if (sub === 'new' && method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const name = String(b.name || '').trim().slice(0, 60);
    const phone = cleanPhone(b.phone);
    const type = typeById(b.typeId);
    const errors = [];
    if (name.length < 2) errors.push('שם הלקוח (לפחות 2 אותיות)');
    if (!/^05\d{8}$/.test(phone)) errors.push(`מספר נייד תקין (התקבל: "${String(b.phone || '').slice(0, 20)}" – צריך 10 ספרות שמתחילות ב-05)`);
    if (!type) errors.push('סוג כרטיסייה');
    if (errors.length) return json({ error: `צריך לתקן: ${errors.join(' · ')}` }, 422);
    const r = await openCard({ name, phone }, type, by);
    if (r.error) return json({ error: r.error, card: staffCard(r.card) }, 409);
    return json({ card: staffCard(r.card), existed: false, renewed: r.renewed });
  }

  const m = sub.match(/^card\/([a-zA-Z0-9]{16})\/(use|renew|undo|cancel)$/);
  if (m && method === 'POST') {
    const card = await getCard(m[1]);
    if (!card) return json({ error: 'כרטיסייה לא נמצאה' }, 404);
    const b = await req.json().catch(() => ({}));
    let r;
    if (m[2] === 'use') r = await useEntries(card, b.n, by);
    else if (m[2] === 'renew') {
      const type = typeById(b.typeId);
      if (!type) return json({ error: 'סוג כרטיסייה לא מוכר' }, 400);
      r = await renewCard(card, type, by);
      if (r.error) return json({ error: r.error, ...(r.card ? { card: staffCard(r.card) } : {}) }, 409);
      return json({ card: staffCard(r.card), renewed: true });
    } else if (m[2] === 'cancel') r = await cancelUse(card, String(b.at || ''), by, { anyTime: by === 'admin' });
    else r = await undoLast(card, by);
    if (r.error) return json({ error: r.error }, 422);
    return json({ card: staffCard(r.card) });
  }
  return json({ error: 'לא נמצא' }, 404);
}
