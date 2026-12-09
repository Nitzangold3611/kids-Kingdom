// POST /api/contact – contact / event / afterschool forms. Saved for the admin inbox + optional email.
import { loadContent, setEnvFromContext, dataStore } from '../lib/store.mjs';
import { addInquiry } from '../lib/inquiries.mjs';
import { cleanPhone } from '../lib/cards.mjs';
import { notifyInquiry } from '../lib/mail.mjs';
import { dateStatus, STATUS_MESSAGE } from '../lib/bookings.mjs';

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const s = (v, max) => String(v ?? '').trim().slice(0, max);
const LIMIT = 8; // per IP per hour

export default async (req, context) => {
  setEnvFromContext(context);
  if (req.method !== 'POST') return json({ error: 'לא נמצא' }, 404);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json({ error: 'בקשה נחסמה' }, 403);
  const b = await req.json().catch(() => ({}));
  if (b.website) return json({ ok: true }); // honeypot

  const ip = (context.ip || 'unknown').replace(/[^a-zA-Z0-9.:]/g, '_');
  const rk = `contact-rate/${ip}`;
  const recent = ((await dataStore().get(rk, { type: 'json' })) || []).filter((t) => t > Date.now() - 3600e3);
  if (recent.length >= LIMIT) return json({ error: 'נשלחו יותר מדי פניות. נסו שוב מאוחר יותר או כתבו לנו בוואטסאפ.' }, 429);

  const content = await loadContent();
  const topic = content.topics.find((t) => t.id === b.topicId && t.active);
  const inq = {
    topicId: topic?.id || '',
    topic: topic?.name || '',
    ...(['en', 'ru'].includes(b.lang) ? { lang: b.lang } : {}),
    name: s(b.name, 80),
    phone: cleanPhone(s(b.phone, 25)),
    email: s(b.email, 120),
    message: s(b.message, 3000),
    eventType: s(b.eventType, 80),
    eventDate: s(b.eventDate, 10),
    kids: s(b.kids, 4),
    childAge: s(b.childAge, 20),
    page: s(b.page, 40),
    extras: (Array.isArray(b.extras) ? b.extras : []).map((x) => s(x, 80)).slice(0, 30),
  };
  const eventType = content.eventTypes.find((e) => e.name === inq.eventType);
  if (eventType) inq.eventTypeId = eventType.id;
  const errors = {};
  if (!topic) errors.topicId = 'נא לבחור נושא';
  if (inq.name.length < 2) errors.name = 'נא למלא שם';
  if (!/^0\d{8,9}$/.test(inq.phone)) errors.phone = 'נא למלא מספר טלפון תקין';
  if (inq.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inq.email)) errors.email = 'כתובת המייל לא תקינה';
  if (inq.eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(inq.eventDate)) errors.eventDate = 'תאריך לא תקין';
  if (inq.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(inq.eventDate)) {
    const st = await dateStatus(content, inq.eventDate);
    if (st !== 'open') errors.eventDate = STATUS_MESSAGE[st];
  }
  if (!b.consent) errors.consent = 'יש לאשר את מדיניות הפרטיות';
  if (Object.keys(errors).length) return json({ error: 'יש כמה שדות שצריך לתקן', errors }, 422);

  await dataStore().setJSON(rk, [...recent, Date.now()]);
  const saved = await addInquiry(inq);
  await notifyInquiry(topic.email, saved, content.settings.name).catch(() => false);
  return json({ ok: true });
};
export const config = { path: '/api/contact' };
