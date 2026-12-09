// Club e-mails through Brevo: welcome mail and newsletters. Env: BREVO_API_KEY, MAIL_FROM (verified in Brevo),
// optional MAIL_FROM_NAME. Without them nothing is sent (joining still works; the admin shows "not connected").
// Israeli spam law (חוק התקשורת 30א): the subject starts with "פרסומת", the sender's details are in the footer and
// every mail has a one-click unsubscribe link + the List-Unsubscribe header.
import crypto from 'node:crypto';
import { getEnvVar } from './auth.mjs';
import { dataStore } from './store.mjs';

const API = 'https://api.brevo.com/v3/smtp/email';

// Every member gets the mails in the language of the site they joined from (he / en / ru).
// Israeli spam law: the subject must start with "פרסומת" – kept in every language, with a translation next to it.
const M = {
  he: { dir: 'rtl', hi: 'היי', members: 'חברי המועדון', details: 'לפרטים', ad: 'פרסומת: ', promos: 'למבצעים שלנו',
    unsub: (n, l) => `קיבלת את המייל כי הצטרפת למועדון הלקוחות של ${n}. <a href="${l}" style="color:${'#d6339a'}">להסרה מרשימת התפוצה לחצו כאן</a>.`,
    welcomeSubject: (n) => `ברוכים הבאים למועדון של ${n}! 🎈`, welcomeTitle: (f) => `היי ${f}, ברוכים הבאים למועדון! 🎈`,
    welcome: 'שמחים שהצטרפתם! מעכשיו תקבלו ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה.' },
  en: { dir: 'ltr', hi: 'Hi', members: 'club members', details: 'Details', ad: 'פרסומת | Advertisement: ', promos: 'See our deals',
    unsub: (n, l) => `You are receiving this e-mail because you joined the ${n} customer club. <a href="${l}" style="color:${'#d6339a'}">Click here to unsubscribe</a>.`,
    welcomeSubject: (n) => `Welcome to the ${n} club! 🎈`, welcomeTitle: (f) => `Hi ${f}, welcome to the club! 🎈`,
    welcome: "We're happy you joined! From now on you'll be the first to hear about our deals, perks and surprises." },
  ru: { dir: 'ltr', hi: 'Привет', members: 'участники клуба', details: 'Подробнее', ad: 'פרסומת | Реклама: ', promos: 'Наши акции',
    unsub: (n, l) => `Вы получили это письмо, потому что вступили в клуб клиентов «${n}». <a href="${l}" style="color:${'#d6339a'}">Нажмите здесь, чтобы отписаться</a>.`,
    welcomeSubject: (n) => `Добро пожаловать в клуб «${n}»! 🎈`, welcomeTitle: (f) => `Привет, ${f}! Добро пожаловать в клуб! 🎈`,
    welcome: 'Рады, что вы с нами! Теперь вы первыми будете узнавать об акциях, бонусах и сюрпризах.' },
};
export const mailLang = (l) => (M[l] ? l : 'he');
/** The site dictionary (/assets/i18n/<lang>.json) – used for texts the staff did not translate by hand. */
const DICTS = {};
async function dict(origin, lang) {
  if (lang === 'he') return {};
  if (!DICTS[lang]) DICTS[lang] = await fetch(`${origin}/assets/i18n/${lang}.json`).then((r) => r.json()).then((d) => d.strings || {}).catch(() => ({}));
  return DICTS[lang];
}
/** obj[key] in `lang`: the staff's own translation (key_en / key_ru), the dictionary (whole text or line by line), or null. */
function trText(obj, key, lang, d) {
  const he = String(obj?.[key] ?? '');
  if (lang === 'he') return he;
  if (obj?.[`${key}_${lang}`]) return obj[`${key}_${lang}`];
  if (d[he.trim()]) return d[he.trim()];
  const lines = he.split('\n').map((x) => x.trim()).filter(Boolean);
  return lines.length && lines.every((x) => d[x]) ? lines.map((x) => d[x]).join('\n') : null;
}
async function localSettings(settings = {}, origin, lang) {
  const d = await dict(origin, lang);
  return { ...settings, name: trText(settings, 'name', lang, d) || (lang === 'he' ? settings.name : M[lang] && (lang === 'en' ? 'Kids Kingdom' : 'Детское королевство')), address: trText(settings, 'address', lang, d) || settings.address, lang };
}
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
  const lang = mailLang(s.lang);
  const dir = M[lang].dir;
  const home = `${origin}${lang === 'he' ? '' : '/' + lang}/`;
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;background:#fff3c9;color:#2b2440;font-family:Arial,Helvetica,sans-serif;direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(160deg,#ffd9ec,#fff1c4,#d6f5e2,#dbe4ff);background-color:#fff3c9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:22px;overflow:hidden">
<tr><td style="height:8px;background:linear-gradient(90deg,#22a35a,#d6339a,#e03a3a,#f2cf4a,#f08a3e,#4a63b5);background-color:${PINK}"></td></tr>
<tr><td align="center" style="padding:22px 24px 6px"><a href="${esc(home)}"><img src="${esc(origin)}/assets/img/logo.png" width="220" alt="${esc(s.name || 'ממלכת הילדים')}" style="display:block;width:220px;max-width:70%;height:auto;border:0"></a></td></tr>
<tr><td style="padding:8px 26px 24px;font-size:16px;line-height:1.7">${body}</td></tr>
<tr><td style="padding:14px 24px;background:#f7f3fb;font-size:12px;line-height:1.6;color:#6b6480">${esc(s.name || 'ממלכת הילדים')}${contact ? ` · ${contact}` : ''} · <a href="${esc(home)}" style="color:${PINK}">${esc(origin.replace(/^https?:\/\//, ''))}</a>${footer}</td></tr>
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
const unsubLink = (origin, id, key, lang = 'he') => `${origin}/api/club/unsubscribe?m=${id}&s=${sig(key, id)}${lang !== 'he' ? `&l=${lang}` : ''}`;
export async function checkUnsub(id, s) {
  if (!/^[a-f0-9]{24}$/.test(String(id)) || typeof s !== 'string' || s.length !== 20) return false;
  return crypto.timingSafeEqual(Buffer.from(s), Buffer.from(sig(await linkSecret(), id)));
}
export const adSubject = (subject, lang = 'he') => { const s = String(subject || '').trim(); return /^פרסומת/.test(s) ? s : `${M[mailLang(lang)].ad}${s}`; };

/** Plain text from the admin (blank line = new paragraph, a line that is only a URL becomes a button). */
function textToHtml(text, lang = 'he') {
  return String(text || '').trim().split(/\n\s*\n/).map((p) => {
    const t = p.trim();
    if (/^https?:\/\/\S+$/.test(t)) return button(t, M[lang].details);
    return `<p style="margin:0 0 14px">${esc(t).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, `<a href="$1" style="color:${PINK}">$1</a>`)}</p>`;
  }).join('');
}
const unsubFooter = (name, link, lang = 'he') => `<br>${M[mailLang(lang)].unsub(esc(name), esc(link))}`;
const firstName = (m, lang = 'he') => String(m.name || '').trim().split(/\s+/)[0] || M[mailLang(lang)].members;

/** nl: { subject, text, image, subject_en, text_en, subject_ru, text_ru } – a member gets their language when it was written. */
export function newsletterEmail(nl, { settings = {}, origin, member = {}, key = '' }) {
  const want = mailLang(member.lang);
  const lang = want !== 'he' && nl[`subject_${want}`] && nl[`text_${want}`] ? want : 'he';
  const subject = lang === 'he' ? nl.subject : nl[`subject_${lang}`];
  const text = lang === 'he' ? nl.text : nl[`text_${lang}`];
  const image = nl.image;
  settings = (settings.byLang || {})[lang] || settings;
  const unsub = member.id && key ? unsubLink(origin, member.id, key, lang) : `${origin}/club`;
  const img = image ? `<p style="margin:0 0 16px"><img src="${esc(image.startsWith('http') ? image : origin + image)}" width="508" alt="" style="display:block;width:100%;height:auto;border-radius:14px;border:0"></p>` : '';
  const body = `${img}<p style="margin:0 0 14px">${M[lang].hi} ${esc(firstName(member, lang))},</p>${textToHtml(text, lang)}`;
  return { subject: adSubject(subject, lang), html: layout({ title: adSubject(subject, lang), body, settings: { ...settings, lang }, origin, footer: unsubFooter(settings.name || 'ממלכת הילדים', unsub, lang) }), unsub };
}

/** One personal mail per member (own name + own unsubscribe link), 100 per Brevo call. */
export async function sendNewsletter(nl, members, { settings, origin }) {
  let sent = 0;
  const errors = [];
  const key = await linkSecret();
  // the business details in each language, for the footer
  settings = { ...settings, byLang: Object.fromEntries(await Promise.all(Object.keys(M).map(async (l) => [l, await localSettings(settings, origin, l)]))) };
  for (let i = 0; i < members.length; i += 100) {
    const chunk = members.slice(i, i + 100).map((m) => ({ m, ...newsletterEmail(nl, { settings, origin, member: m, key }) }));
    const versions = chunk.map(({ m, subject, html, unsub }) => ({ to: [{ email: m.email, ...(m.name ? { name: m.name } : {}) }], subject, htmlContent: html, headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }));
    const r = await sendMail({ subject: chunk[0].subject, html: chunk[0].html, versions, tags: ['newsletter'] }, settings?.name);
    if (r.ok) sent += chunk.length;
    else errors.push(r.error);
  }
  return { sent, failed: members.length - sent, error: errors[0] };
}

/** Welcome mail right after joining, in the member's language (no-op without Brevo; never throws – joining must not fail because of mail). */
export async function sendWelcome(member, { settings = {}, club = {}, origin }) {
  try {
    if (!mailEnabled() || !member?.email) return;
    const key = await linkSecret();
    const lang = mailLang(member.lang);
    const d = await dict(origin, lang);
    const s = await localSettings(settings, origin, lang);
    const name = s.name || 'ממלכת הילדים';
    const welcome = trText(club, 'welcome', lang, d) || M[lang].welcome;
    const perks = String(trText(club, 'perks', lang, d) || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const body = `<h1 style="margin:0 0 8px;font-size:23px;color:${PINK}">${esc(M[lang].welcomeTitle(firstName(member, lang)))}</h1>
<p style="margin:0 0 12px">${esc(welcome)}</p>
${perks.length ? `<ul style="margin:0 0 8px;padding-inline-start:20px;line-height:1.9">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
${button(`${origin}${lang === 'he' ? '' : '/' + lang}/promos`, M[lang].promos)}`;
    const subject = M[lang].welcomeSubject(name);
    await sendMail({ to: { email: member.email, ...(member.name ? { name: member.name } : {}) }, subject, html: layout({ title: subject, body, settings: s, origin, footer: unsubFooter(name, unsubLink(origin, member.id, key, lang), lang) }), tags: ['welcome'] }, name);
  } catch (e) {
    console.error('welcome mail', e);
  }
}

/** The personal punch-card link by e-mail (a service mail, not an ad). Returns { ok } or { error }. */
export async function sendCardMail({ name, email, card }, { settings = {}, origin }) {
  if (!mailEnabled()) return { error: 'שליחת מיילים עוד לא מחוברת (Brevo)' };
  const site = settings.name || 'ממלכת הילדים';
  const link = `${origin}/k/${card.token}`;
  const first = String(name || '').trim().split(/\s+/)[0] || '';
  const until = card.expires ? card.expires.split('-').reverse().join('/') : '';
  const body = `<h1 style="margin:0 0 8px;font-size:23px;color:${PINK}">היי ${esc(first)}, הכרטיסייה שלך מוכנה! 🎟️</h1>
<p style="margin:0 0 12px">בכרטיסייה ${card.remaining} כניסות${until ? ` (בתוקף עד ${until})` : ''}. בכניסה למשחקייה מציגים את הקוד שבכרטיסייה – ואנחנו מנקבים.</p>
<p style="margin:0 0 12px">טיפ: פתחו את הקישור ולחצו ״שמירה בטלפון״ – והכרטיסייה תהיה על מסך הבית.</p>
${button(link, 'לכרטיסייה שלי')}`;
  const subject = `הכרטיסייה הדיגיטלית שלך – ${site} 🎟️`;
  try {
    const r = await sendMail({ to: { email, ...(name ? { name } : {}) }, subject, html: layout({ title: subject, body, settings, origin }), tags: ['card'] }, site);
    return r?.ok === false ? { error: r.error || 'שליחת המייל נכשלה' } : { ok: true };
  } catch (e) {
    console.error('card mail', e);
    return { error: 'שליחת המייל נכשלה' };
  }
}
