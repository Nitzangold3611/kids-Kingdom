// POST /api/club – join the customer club (/club page or the footer form).
// GET|POST /api/club/unsubscribe?m=<member id>&s=<signature> – the link at the bottom of every club e-mail.
import { setEnvFromContext, loadContent, dataStore } from '../lib/store.mjs';
import { joinClub, EMAIL, getMemberById, setMemberStatus } from '../lib/club.mjs';
import { checkUnsub, esc, sendWelcome, mailLang } from '../lib/newsletter.mjs';
import { cleanPhone } from '../lib/cards.mjs';

const page = (title, text, lang = 'he') => new Response(`<!doctype html><html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="stylesheet" href="/assets/css/site.css"></head>
<body><main class="wrap" style="max-width:560px;margin:60px auto;text-align:center"><a href="${HOME[lang]}"><img src="/assets/img/logo.webp" alt="${esc(BRAND[lang])}" width="260" style="height:auto;margin:auto"></a>
<section class="panel" style="margin-top:24px"><h1>${esc(title)}</h1><p>${text}</p><p><a class="btn" href="${HOME[lang]}">${TO_SITE[lang]}</a></p></section></main></body></html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
const HOME = { he: '/', en: '/en/', ru: '/ru/' };
const BRAND = { he: 'ממלכת הילדים', en: 'Kids Kingdom', ru: 'Детское королевство' };
const TO_SITE = { he: 'לאתר', en: 'To the website', ru: 'На сайт' };
const UNSUB = {
  he: { bad: ['הקישור לא תקין', 'אפשר לבקש הסרה מהדיוור גם בטלפון או בוואטסאפ למשחקייה.'], done: 'הוסרת מרשימת התפוצה', text: 'לא נשלח אליך יותר מיילים של מבצעים. רוצים לחזור? אפשר להצטרף שוב <a href="/club">בעמוד המועדון</a>.' },
  en: { bad: ['The link is not valid', 'You can also ask to unsubscribe by phone or WhatsApp.'], done: 'You have been unsubscribed', text: 'We will not send you promotional e-mails any more. Changed your mind? You can join again on <a href="/en/club">the club page</a>.' },
  ru: { bad: ['Ссылка недействительна', 'Отписаться можно также по телефону или в WhatsApp.'], done: 'Вы отписаны от рассылки', text: 'Мы больше не будем присылать вам рекламные письма. Передумали? Можно снова вступить <a href="/ru/club">на странице клуба</a>.' },
};
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const clean = (v, max) => String(v ?? '').trim().slice(0, max);

async function rateLimited(ip) {
  const key = `club-rate/${String(ip).replace(/[^a-zA-Z0-9.:]/g, '_')}`;
  const s = dataStore();
  const list = ((await s.get(key, { type: 'json' })) || []).filter((t) => t > Date.now() - 3600_000);
  if (list.length >= 8) return true;
  await s.setJSON(key, [...list, Date.now()]);
  return false;
}

export default async (req, context) => {
  setEnvFromContext(context);
  const url = new URL(req.url);
  if (url.pathname === '/api/club/unsubscribe') {
    const id = url.searchParams.get('m');
    const lang = mailLang(url.searchParams.get('l'));
    const T = UNSUB[lang];
    if (!(await checkUnsub(id, url.searchParams.get('s')))) return page(T.bad[0], T.bad[1], lang);
    const m = await getMemberById(id);
    if (m && m.status !== 'removed') await setMemberStatus(id, 'removed');
    if (req.method === 'POST') return json({ ok: true }); // one-click unsubscribe from the mail app
    return page(T.done, `${m ? esc(m.email) + ' – ' : ''}${T.text}`, lang);
  }
  if (req.method !== 'POST') return json({ error: 'לא נמצא' }, 404);
  const o = req.headers.get('origin');
  if (o && o !== url.origin) return json({ error: 'בקשה נחסמה' }, 403);
  const b = await req.json().catch(() => null);
  if (!b) return json({ error: 'בקשה לא תקינה' }, 400);
  if (b.website) return json({ ok: true }); // honeypot
  if (await rateLimited(context.ip || 'unknown')) return json({ error: 'יותר מדי ניסיונות – נסו שוב בעוד שעה' }, 429);
  const name = clean(b.name, 60);
  const email = clean(b.email, 120);
  const phone = b.phone ? cleanPhone(clean(b.phone, 24)) : '';
  const childBirthday = /^\d{4}-\d{2}-\d{2}$/.test(b.childBirthday || '') ? b.childBirthday : '';
  const errors = [];
  if (name.length < 2) errors.push('שם');
  if (!EMAIL.test(email)) errors.push('מייל תקין');
  if (phone && !/^05\d{8}$/.test(phone)) errors.push('נייד תקין (או להשאיר ריק)');
  if (!b.consent) errors.push('אישור קבלת דיוור וגיל 18');
  if (errors.length) return json({ error: `חסר: ${errors.join(', ')}` }, 422);
  const content = await loadContent();
  const src = /^[a-z0-9-]{1,20}$/.test(b.src || '') ? b.src : '';
  const { existed, member } = await joinClub({ name, email, phone, childBirthday, source: src ? `form-${src}` : 'form', lang: mailLang(b.lang) }, { ip: context.ip || '', siteName: content.settings?.name });
  if (!existed) await sendWelcome(member, { settings: content.settings, club: content.club, origin: url.origin });
  return json({ ok: true, existed });
};

export const config = { path: ['/api/club', '/api/club/unsubscribe'] };
