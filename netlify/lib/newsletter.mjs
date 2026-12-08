// Club e-mails through Brevo: welcome mail and newsletters. Env: BREVO_API_KEY, MAIL_FROM (verified in Brevo),
// optional MAIL_FROM_NAME. Without them nothing is sent (joining still works; the admin shows "not connected").
// Israeli spam law (חוק התקשורת 30א): the subject starts with "פרסומת", the sender's details are in the footer and
// every mail has a one-click unsubscribe link + the List-Unsubscribe header.
import crypto from 'node:crypto';
import { getEnvVar } from './auth.mjs';
import { dataStore } from './store.mjs';

const API = 'https://api.brevo.com/v3/smtp/email';
const PINK = '#d6339a';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const mailEnabled = () => !!(getEnvVar('BREVO_API_KEY') && getEnvVar('MAIL_FROM'));

/** One message, or `versions` (Brevo messageVersions – every recipient gets their own subject/html). */
export async function sendMail({ to, subject, html, headers, versions, tags }, siteName) {
  if (!mailEnabled()) return { ok: false, status: 409, error: 'שליחת מיילים לא מחוברת (חסר BREVO_API_KEY / MAIL_FROM ב-Netlify)' };
  const body = {
    sender: { name: getEnvVar('MAIL_FROM_NAME') || siteName || 'ממלכת הילדים', email: getEnvVar('MAIL_FROM') },
    subject, htmlContent: html,
    ...(headers ? { headers } : {}), ...(tags ? { tags } : {}),
    ...(versions ? { messageVersions: versions } : { to: [].concat(to) }),
  };
  try {
    const res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', 'api-key': getEnvVar('BREVO_API_KEY') }, body: JSON.stringify(body) });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    console.error('brevo send failed', res.status, data?.code, data?.message);
    const m = String(data?.message || '');
    return { ok: false, status: 502, error: res.status === 401 ? 'מפתח Brevo לא תקין או שהשרת חסום ב-Brevo' : /sender/i.test(m) ? 'כתובת השולח לא מאומתת ב-Brevo' : /credit|quota|limit/i.test(m) ? 'הגעתם למכסת השליחה היומית ב-Brevo' : 'שליחת המייל נכשלה' };
  } catch {
    return { ok: false, status: 502, error: 'שליחת המייל נכשלה' };
  }
}

/** Colourful kids look, right-to-left, logo on top, business details + unsubscribe at the bottom. */
function layout({ title, body, settings: s = {}, origin, footer = '' }) {
  const contact = [s.address, s.phone].filter(Boolean).map(esc).join(' · ');
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;background:#fff3c9;color:#2b2440;font-family:Arial,Helvetica,sans-serif;direction:rtl;text-align:right">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(160deg,#ffd9ec,#fff1c4,#d6f5e2,#dbe4ff);background-color:#fff3c9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:22px;overflow:hidden">
<tr><td style="height:8px;background:linear-gradient(90deg,#22a35a,#d6339a,#e03a3a,#f2cf4a,#f08a3e,#4a63b5);background-color:${PINK}"></td></tr>
<tr><td align="center" style="padding:22px 24px 6px"><a href="${esc(origin)}/"><img src="${esc(origin)}/assets/img/logo.png" width="220" alt="${esc(s.name || 'ממלכת הילדים')}" style="display:block;width:220px;max-width:70%;height:auto;border:0"></a></td></tr>
<tr><td style="padding:8px 26px 24px;font-size:16px;line-height:1.7">${body}</td></tr>
<tr><td style="padding:14px 24px;background:#f7f3fb;font-size:12px;line-height:1.6;color:#6b6480">${esc(s.name || 'ממלכת הילדים')}${contact ? ` · ${contact}` : ''} · <a href="${esc(origin)}/" style="color:${PINK}">${esc(origin.replace(/^https?:\/\//, ''))}</a>${footer}</td></tr>
</table></td></tr></table></body></html>`;
}
const button = (href, label) => `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:${PINK};color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:999px">${esc(label)}</a></p>`;

// signed unsubscribe links (secret kept in the data store, created on first use)
let SECRET = null;
async function linkSecret() {
  if (SECRET) return SECRET;
  const s = dataStore();
  SECRET = await s.get('secrets/mail-link', { type: 'text' });
  if (!SECRET) { SECRET = crypto.randomBytes(32).toString('hex'); await s.set('secrets/mail-link', SECRET); }
  return SECRET;
}
const sig = (key, id) => crypto.createHmac('sha256', key).update(`unsub:${id}`).digest('hex').slice(0, 20);
const unsubLink = (origin, id, key) => `${origin}/api/club/unsubscribe?m=${id}&s=${sig(key, id)}`;
export async function checkUnsub(id, s) {
  if (!/^[a-f0-9]{24}$/.test(String(id)) || typeof s !== 'string' || s.length !== 20) return false;
  return crypto.timingSafeEqual(Buffer.from(s), Buffer.from(sig(await linkSecret(), id)));
}
export const adSubject = (subject) => { const s = String(subject || '').trim(); return /^פרסומת/.test(s) ? s : `פרסומת: ${s}`; };

/** Plain text from the admin (blank line = new paragraph, a line that is only a URL becomes a button). */
function textToHtml(text) {
  return String(text || '').trim().split(/\n\s*\n/).map((p) => {
    const t = p.trim();
    if (/^https?:\/\/\S+$/.test(t)) return button(t, 'לפרטים');
    return `<p style="margin:0 0 14px">${esc(t).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, `<a href="$1" style="color:${PINK}">$1</a>`)}</p>`;
  }).join('');
}
const unsubFooter = (name, link) => `<br>קיבלת את המייל כי הצטרפת למועדון הלקוחות של ${esc(name)}. <a href="${esc(link)}" style="color:${PINK}">להסרה מרשימת התפוצה לחצו כאן</a>.`;
const firstName = (m) => String(m.name || '').trim().split(/\s+/)[0] || 'חברי המועדון';

export function newsletterEmail({ subject, text, image }, { settings = {}, origin, member = {}, key = '' }) {
  const unsub = member.id && key ? unsubLink(origin, member.id, key) : `${origin}/club`;
  const img = image ? `<p style="margin:0 0 16px"><img src="${esc(image.startsWith('http') ? image : origin + image)}" width="508" alt="" style="display:block;width:100%;height:auto;border-radius:14px;border:0"></p>` : '';
  const body = `${img}<p style="margin:0 0 14px">היי ${esc(firstName(member))},</p>${textToHtml(text)}`;
  return { subject: adSubject(subject), html: layout({ title: adSubject(subject), body, settings, origin, footer: unsubFooter(settings.name || 'ממלכת הילדים', unsub) }), unsub };
}

/** One personal mail per member (own name + own unsubscribe link), 100 per Brevo call. */
export async function sendNewsletter(nl, members, { settings, origin }) {
  let sent = 0;
  const errors = [];
  const key = await linkSecret();
  for (let i = 0; i < members.length; i += 100) {
    const chunk = members.slice(i, i + 100).map((m) => ({ m, ...newsletterEmail(nl, { settings, origin, member: m, key }) }));
    const versions = chunk.map(({ m, subject, html, unsub }) => ({ to: [{ email: m.email, ...(m.name ? { name: m.name } : {}) }], subject, htmlContent: html, headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }));
    const r = await sendMail({ subject: chunk[0].subject, html: chunk[0].html, versions, tags: ['newsletter'] }, settings?.name);
    if (r.ok) sent += chunk.length;
    else errors.push(r.error);
  }
  return { sent, failed: members.length - sent, error: errors[0] };
}

/** Welcome mail right after joining (no-op without Brevo; never throws – joining must not fail because of mail). */
export async function sendWelcome(member, { settings = {}, club = {}, origin }) {
  try {
    if (!mailEnabled() || !member?.email) return;
    const key = await linkSecret();
    const name = settings.name || 'ממלכת הילדים';
    const perks = String(club.perks || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const body = `<h1 style="margin:0 0 8px;font-size:23px;color:${PINK}">היי ${esc(firstName(member))}, ברוכים הבאים למועדון! 🎈</h1>
<p style="margin:0 0 12px">${esc(club.welcome || 'שמחים שהצטרפתם! מעכשיו תקבלו ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה.')}</p>
${perks.length ? `<ul style="margin:0 0 8px;padding-inline-start:20px;line-height:1.9">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
${button(`${origin}/promos`, 'למבצעים שלנו')}`;
    const subject = `ברוכים הבאים למועדון של ${name}! 🎈`;
    await sendMail({ to: { email: member.email, ...(member.name ? { name: member.name } : {}) }, subject, html: layout({ title: subject, body, settings, origin, footer: unsubFooter(name, unsubLink(origin, member.id, key)) }), tags: ['welcome'] }, name);
  } catch (e) {
    console.error('welcome mail', e);
  }
}
