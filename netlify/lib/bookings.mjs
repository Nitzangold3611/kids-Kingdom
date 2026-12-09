// Event calendar: bookings (one JSON per event) + locked dates. Per environment, like everything else.
//   bookings/<YYYY-MM-DD>/<id>  – an event (pending / confirmed / cancelled)
//   calendar/blocks             – [{ date, reason }]  dates closed for new bookings
import crypto from 'node:crypto';
import { dataStore } from './store.mjs';

export const BOOKING_STATUS = { pending: 'ממתין לאישור', confirmed: 'מאושר', cancelled: 'בוטל' };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const todayIL = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Rules from the content document (admin → אירועים → הגדרות יומן). */
export function eventRules(content) {
  const r = content.eventRules || {};
  return { maxPerDay: Math.max(1, Number(r.maxPerDay) || 2), minDaysAhead: r.minDaysAhead == null || r.minDaysAhead === '' ? 2 : Math.max(0, Number(r.minDaysAhead) || 0), maxMonthsAhead: Math.max(1, Number(r.maxMonthsAhead) || 6) };
}

// ---------- locked dates ----------
export async function getBlocks() {
  return (await dataStore().get('calendar/blocks', { type: 'json' })) || [];
}
/** Lock / unlock one date, or every date from `date` to `to` (up to 92 days). */
export async function setBlock(date, blocked, reason = '', to = '') {
  if (!DATE.test(date) || (to && !DATE.test(to))) throw new Error('תאריך לא תקין');
  if (to && to < date) throw new Error('תאריך הסיום לפני תאריך ההתחלה');
  const dates = [date];
  for (let d = new Date(date + 'T12:00:00Z'); to && dates.at(-1) < to; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    dates.push(d.toISOString().slice(0, 10));
    if (dates.length > 92) throw new Error('אפשר לנעול עד 92 ימים בבת אחת');
  }
  const set = new Set(dates);
  const list = (await getBlocks()).filter((b) => !set.has(b.date));
  if (blocked) for (const d of dates) list.push({ date: d, reason: String(reason).slice(0, 120) });
  list.sort((a, b) => (a.date < b.date ? -1 : 1));
  await dataStore().setJSON('calendar/blocks', list);
  return list;
}

// ---------- bookings ----------
export async function listBookings(fromDate, toDate) {
  const s = dataStore();
  const months = new Set();
  for (let d = fromDate.slice(0, 7); d <= toDate.slice(0, 7); ) {
    months.add(d);
    const [y, m] = d.split('-').map(Number);
    d = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  const keys = [];
  for (const m of months) keys.push(...(await s.list({ prefix: `bookings/${m}` })).blobs.map((b) => b.key));
  const all = (await Promise.all(keys.map((k) => s.get(k, { type: 'json' })))).filter(Boolean);
  return all.filter((b) => b.date >= fromDate && b.date <= toDate).sort((a, b) => (a.date + (a.start || '') < b.date + (b.start || '') ? -1 : 1));
}

function clean(b, eventTypes) {
  const type = eventTypes.find((t) => t.id === b.eventTypeId);
  const out = {
    date: String(b.date || ''),
    start: String(b.start || ''),
    end: String(b.end || ''),
    eventTypeId: type?.id || '',
    eventTypeName: type?.name || String(b.eventTypeName || '').slice(0, 80),
    name: String(b.name || '').trim().slice(0, 80),
    phone: String(b.phone || '').trim().slice(0, 20),
    email: String(b.email || '').trim().slice(0, 120),
    childName: String(b.childName || '').trim().slice(0, 60),
    childAge: String(b.childAge || '').trim().slice(0, 20),
    kids: b.kids === '' || b.kids == null ? null : Math.max(0, Math.round(Number(b.kids)) || 0),
    extras: (Array.isArray(b.extras) ? b.extras : []).map((x) => String(x).slice(0, 80)).slice(0, 30),
    price: b.price === '' || b.price == null ? null : Math.max(0, Number(b.price) || 0),
    deposit: b.deposit === '' || b.deposit == null ? null : Math.max(0, Number(b.deposit) || 0),
    notes: String(b.notes || '').slice(0, 3000),
    status: BOOKING_STATUS[b.status] ? b.status : 'pending',
    inquiryId: String(b.inquiryId || '').slice(0, 20),
  };
  const errors = [];
  if (!DATE.test(out.date)) errors.push('תאריך');
  if (out.start && !TIME.test(out.start)) errors.push('שעת התחלה');
  if (out.end && !TIME.test(out.end)) errors.push('שעת סיום');
  if (out.name.length < 2) errors.push('שם');
  return { out, errors };
}

export async function saveBooking(id, data, eventTypes, by) {
  const { out, errors } = clean(data, eventTypes);
  if (errors.length) return { error: `חסר או לא תקין: ${errors.join(', ')}` };
  const s = dataStore();
  let old = null;
  if (id) {
    const key = (await s.list({ prefix: 'bookings/' })).blobs.map((b) => b.key).find((k) => k.endsWith(`/${id}`));
    old = key ? await s.get(key, { type: 'json' }) : null;
    if (!old) return { error: 'האירוע לא נמצא' };
  }
  const now = new Date().toISOString();
  const booking = { ...(old || { id: crypto.randomBytes(8).toString('hex'), createdAt: now, createdBy: by }), ...out, updatedAt: now };
  if (old && old.date !== booking.date) await s.delete(`bookings/${old.date}/${old.id}`);
  await s.setJSON(`bookings/${booking.date}/${booking.id}`, booking);
  return { booking };
}

export async function deleteBooking(id) {
  const s = dataStore();
  const { blobs } = await s.list({ prefix: 'bookings/' });
  const key = blobs.map((b) => b.key).find((k) => k.endsWith(`/${id}`));
  if (key) await s.delete(key);
  return !!key;
}

/**
 * Availability for the public site – statuses only, never details.
 * closed: locked by the admin · past: too soon or in the past · full: confirmed events reached the daily limit
 */
export async function availability(content, from, to) {
  const rules = eventRules(content);
  const first = addDays(todayIL(), rules.minDaysAhead);
  const last = addDays(todayIL(), rules.maxMonthsAhead * 31);
  const blocks = await getBlocks();
  const bookings = (await listBookings(from, to)).filter((b) => b.status === 'confirmed');
  const days = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const block = blocks.find((b) => b.date === d);
    const count = bookings.filter((b) => b.date === d).length;
    days[d] = d < first || d > last ? 'past' : block ? 'closed' : count >= rules.maxPerDay ? 'full' : 'open';
  }
  return { days, rules: { minDaysAhead: rules.minDaysAhead, first, last } };
}

export async function dateStatus(content, date) {
  if (!DATE.test(date || '')) return 'invalid';
  return (await availability(content, date, date)).days[date];
}
export const STATUS_MESSAGE = {
  closed: 'התאריך הזה סגור להזמנות. אפשר לבחור תאריך אחר או לכתוב לנו בוואטסאפ.',
  full: 'התאריך הזה כבר מלא. אפשר לבחור תאריך אחר או לכתוב לנו בוואטסאפ.',
  past: 'אי אפשר להזמין לתאריך הזה (קרוב מדי או רחוק מדי). אפשר לבחור תאריך אחר או לכתוב לנו בוואטסאפ.',
  invalid: 'תאריך לא תקין',
};
