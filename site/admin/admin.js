// ממלכת הילדים – admin (single-page app, same model as Parco): loads the whole content document,
// edits it locally and saves it as one version. Inquiries and punch cards are saved immediately.
import { esc, DAYS, toast, imgUrl } from '/assets/js/common.js';
import { VERSION } from '/assets/js/version.js';
import { dateIL, entriesHTML } from '/assets/js/card-ui.js';

const app = document.getElementById('app');
const S = { content: null, base: 0, dirty: false, view: 'inquiries', edit: null, env: 'production', saving: false, inquiries: null, cards: null, editLang: 'he', ai: false };

const VIEWS = [
  ['inquiries', 'פניות', '📥'],
  ['calendar', 'יומן אירועים', '📅'],
  ['topics', 'נושאי פנייה', '🏷️'],
  ['events', 'אירועים', '🎂'],
  ['promos', 'מבצעים', '🎁'],
  ['menu', 'תפריט קפיטריה', '☕'],
  ['pages', 'צהרון ואודות', '📄'],
  ['hours', 'שעות פעילות', '🕘'],
  ['cards', 'כרטיסיות', '🎟️'],
  ['club', 'מועדון לקוחות', '💌'],
  ['settings', 'פרטי העסק וניווט', '⚙️'],
];
const COLORS = [['magenta', 'מג׳נטה'], ['sky', 'כחול'], ['grass', 'ירוק'], ['cherry', 'אדום'], ['sun', 'צהוב'], ['tangerine', 'כתום']];
const INQ_STATUS = { new: ['חדשה', 'var(--magenta)'], in_progress: ['בטיפול', 'var(--sun)'], closed: ['נסגרה', '#8f879e'] };

/** Field definitions for the list editors. path = where the list lives in the content document. */
const LISTS = {
  topics: {
    path: 'topics', title: 'נושאי פנייה', label: (x) => x.name, sub: (x) => [x.email || 'אין מייל – הפניות רק בתיבת הפניות', !x.active && 'מוסתר'],
    help: 'הנושאים מופיעים בטופס יצירת הקשר. כל פנייה נשמרת בתיבת הפניות, ונשלחת גם במייל לכתובת של הנושא (אפשר כמה כתובות מופרדות בפסיק).',
    fields: [['name', 'שם הנושא', 'text'], ['email', 'מייל שמקבל את הפניות', 'email'], ['active', 'מוצג באתר', 'bool']],
    blank: () => ({ id: uid('t'), name: '', email: '', active: true }),
  },
  events: {
    path: 'eventTypes', title: 'סוגי אירועים', label: (x) => x.name, sub: (x) => [x.priceFrom != null ? `מ-${x.priceFrom} ₪` : 'מחיר בהתאמה', x.duration, !x.active && 'מוסתר'], img: true,
    fields: [['name', 'שם האירוע', 'text'], ['short', 'תיאור קצר', 'textarea'], ['includes', 'מה כלול (שורה לכל פריט)', 'lines'], ['duration', 'משך', 'text'], ['kids', 'מספר ילדים', 'text'], ['priceFrom', 'מחיר החל מ- (₪, ריק = בהתאמה אישית)', 'num'], ['extras', 'תוספות לאירוע – שורה לכל תוספת: שם | מחיר (להוסיף "| לילד" למחיר לכל ילד)', 'extras'], ['color', 'צבע הכרטיס', 'color'], ['image', 'תמונה (4:3)', 'image'], ['active', 'מוצג באתר', 'bool']],
    blank: () => ({ id: uid('e'), name: '', short: '', includes: [], extras: [], duration: '', kids: '', priceFrom: null, image: '', color: 'magenta', active: true }),
  },
  promos: {
    path: 'promotions', title: 'מבצעים', img: true, label: (x) => x.title,
    sub: (x) => [x.priceText, x.start || x.end ? `${x.start ? dateIL(x.start) : ''}–${x.end ? dateIL(x.end) : ''}` : 'בלי תאריכים', x.popup && '🔔 חלון קופץ', !x.active && 'כבוי'],
    help: 'מבצעים פעילים מוצגים בעמוד המבצעים ובדף הבית, עם כפתורי שיתוף לרשתות. מבצע עם "חלון קופץ" יופיע בכל כניסה לאתר (בתאריכי המבצע). תאריכים ריקים = בלי הגבלה. לכל מבצע יש קישור משלו – ובו הכותרת, התיאור והתמונה שמופיעים בגוגל ובתצוגה המקדימה בוואטסאפ / פייסבוק.',
    fields: [['title', 'כותרת', 'text'], ['text', 'טקסט קצר – מוצג בכרטיס ברשימת המבצעים (2–3 שורות)', 'textarea'], ['priceText', 'מחיר / הדגשה (מספר בלבד = יוצג עם ₪; או למשל: 20% הנחה)', 'text'], ['image', 'תמונה ראשית (בכרטיס ובראש עמוד המבצע; רוחב 16:10)', 'image'],
      ['_page', 'עמוד המבצע (נפתח בכפתור ״לפרטים נוספים״)', 'heading'], ['body', 'כל המידע על המבצע – לעמוד המבצע (״## ״ בתחילת שורה = כותרת, ״- ״ = רשימה, שורה ריקה = פסקה חדשה)', 'longtext'], ['images', 'תמונות נוספות לעמוד המבצע (גלריה)', 'images'], ['_more', 'תאריכים, כפתור ותצוגה', 'heading'], ['start', 'מתאריך', 'date'], ['end', 'עד תאריך', 'date'], ['ctaLabel', 'טקסט הכפתור', 'text'], ['ctaLink', 'הכפתור מוביל אל', 'cta'], ['color', 'צבע', 'color'], ['popup', '🔔 להציג כחלון קופץ בכניסה לאתר', 'bool'], ['active', 'פעיל', 'bool'], ['_seo', 'קידום (SEO) ושיתוף', 'heading'], ['slug', 'כתובת המבצע (אותיות באנגלית/עברית, מספרים ומקפים; ריק = אוטומטי)', 'slug'], ['seoTitle', 'כותרת לגוגל ולשיתוף (עד 60 תווים; ריק = כותרת המבצע)', 'counter60'], ['seoDescription', 'תיאור לגוגל ולשיתוף (עד 160 תווים; ריק = התיאור)', 'counter160'], ['ogImage', 'תמונה לשיתוף ברשתות (1200×630; ריק = תמונת המבצע / הלוגו)', 'image'], ['_link', 'קישור המבצע', 'promolink']],
    blank: () => ({ id: uid('pr'), title: '', text: '', priceText: '', image: '', start: '', end: '', ctaLabel: 'לפרטים', ctaLink: 'whatsapp', color: 'magenta', popup: false, active: true }),
  },
  items: {
    path: 'menu.items', title: 'פריטים', label: (x) => x.name, sub: (x) => [`${x.price} ₪`, x.available === false && 'אזל היום'], img: true, groupBy: 'categoryId',
    fields: [['name', 'שם הפריט', 'text'], ['categoryId', 'קטגוריה', 'category'], ['desc', 'תיאור', 'text'], ['price', 'מחיר (₪)', 'num'], ['tags', 'תגיות (מופרדות בפסיק, למשל: טבעוני, ללא גלוטן)', 'tags'], ['image', 'תמונה (ריבוע)', 'image'], ['available', 'זמין היום', 'bool']],
    blank: () => ({ id: uid('m'), categoryId: S.content.menu.categories[0]?.id || '', name: '', desc: '', price: 0, image: '', tags: [], available: true }),
  },
  categories: {
    path: 'menu.categories', title: 'קטגוריות', label: (x) => x.name, sub: (x) => [`${S.content.menu.items.filter((i) => i.categoryId === x.id).length} פריטים`],
    fields: [['name', 'שם הקטגוריה', 'text']],
    blank: () => ({ id: uid('c'), name: '' }),
    canDelete: (x) => !S.content.menu.items.some((i) => i.categoryId === x.id) || 'יש בקטגוריה פריטים – העבירו או מחקו אותם קודם',
  },
  special: {
    path: 'specialHours', title: 'שעות מיוחדות – חגים וחופשות', label: (x) => `${dateIL(x.date)} ${x.label ? '· ' + x.label : ''}`, sub: (x) => [x.closed ? 'סגור' : `${x.open}–${x.close}`], noOrder: true,
    help: 'שעות מיוחדות גוברות על השעות הקבועות בתאריך שלהן, ומוצגות בתחתית האתר מראש.',
    fields: [['date', 'תאריך', 'date'], ['label', 'סיבה (למשל: ערב חג)', 'text'], ['closed', 'סגור כל היום', 'bool'], ['open', 'פתיחה', 'time'], ['close', 'סגירה', 'time']],
    blank: () => ({ id: uid('s'), date: '', label: '', closed: false, open: '10:00', close: '14:00' }),
  },
  cardTypes: {
    path: 'cardTypes', title: 'סוגי כרטיסיות', label: (x) => x.name, sub: (x) => [`${x.entries} כניסות`, `${x.price} ₪`, `תוקף ${x.validMonths} חודשים`, !x.active && 'מוסתר'],
    fields: [['name', 'שם', 'text'], ['entries', 'מספר כניסות', 'int'], ['price', 'מחיר (₪)', 'num'], ['validMonths', 'תוקף (חודשים)', 'int'], ['active', 'פעיל (באתר ובקופה)', 'bool']],
    blank: () => ({ id: uid('p'), name: '', entries: 10, price: 0, validMonths: 6, active: true }),
  },
};

// ---------- helpers ----------
const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const getPath = (path) => path.split('.').reduce((o, k) => o?.[k], S.content);
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const $ = (s, r = document) => r.querySelector(s);
function markDirty() {
  S.dirty = true;
  $('.savebar')?.classList.add('show');
}
async function api(path, opts = {}) {
  const res = await fetch(`/api/admin/${path}`, { credentials: 'same-origin', cache: 'no-store', ...opts });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== 'login') {
    renderLogin(S.dirty ? 'פג תוקף ההתחברות. התחברו שוב – השינויים שלא נשמרו לא יאבדו ויישמרו מיד אחרי הכניסה.' : 'פג תוקף ההתחברות. התחברו שוב.');
    throw new Error('unauthorized');
  }
  return { ok: res.ok, status: res.status, data };
}

// ---------- login: Netlify Identity (each manager is invited by e-mail and picks their own password) ----------
const ID = '/.netlify/identity';
async function idFetch(path, opts = {}) {
  const res = await fetch(ID + path, opts).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  return { ok: !!res?.ok, status: res?.status || 0, data };
}
const idError = (r) => {
  const m = `${r.data.error_description || r.data.msg || r.data.error || ''}`;
  if (!r.status) return 'אין חיבור – נסו שוב';
  if (r.status === 404) return 'ניהול משתמשים (Identity) לא מופעל באתר הזה';
  if (/invalid_grant|No user found|Invalid Password/i.test(m)) return 'מייל או סיסמה שגויים';
  if (/not confirmed/i.test(m)) return 'החשבון עוד לא אושר – פתחו את ההזמנה מהמייל';
  if (/expired|invalid.*token|not found/i.test(m)) return 'הקישור כבר לא בתוקף. בקשו הזמנה חדשה או ״שכחתי סיסמה״';
  if (/password/i.test(m)) return 'הסיסמה לא תקינה – לפחות 8 תווים';
  return m || 'שגיאה';
};
/** Identity access token → our session cookie. */
async function finishLogin(accessToken) {
  const r = await api('login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identityToken: accessToken }) });
  if (!r.ok) return renderLogin(r.data.error || 'שגיאה');
  // logged out in the middle of work (session expired): keep the unsaved changes and finish the save
  if (S.content && S.dirty) {
    shell();
    if (S.retrySave) { S.retrySave = false; save(); }
    return;
  }
  start();
}
const loginShell = (inner) => `<main class="login"><form id="login-form" class="panel" novalidate>
    <img src="/assets/img/logo.webp" alt="ממלכת הילדים" width="719" height="267">${inner}</form></main>`;
const alertP = (msg, ok) => `<p class="${ok ? 'ok-box' : 'alert'}" role="${ok ? 'status' : 'alert'}" ${msg ? '' : 'hidden'}>${esc(msg)}</p>`;

function renderLogin(msg = '', ok = false) {
  app.innerHTML = loginShell(`
      <h1>כניסה למערכת הניהול</h1>
      <label class="f-field"><span>מייל</span><input type="email" name="email" dir="ltr" autocomplete="username" required autofocus value="${esc(S.lastEmail || '')}"></label>
      <label class="f-field"><span>סיסמה</span><input type="password" name="password" dir="ltr" autocomplete="current-password" required></label>
      ${alertP(msg, ok)}
      <button class="btn" type="submit">כניסה</button>
      <button class="link-btn" type="button" id="forgot">שכחתי סיסמה</button>
      <details class="muted"><summary>כניסה עם סיסמת מנהל (גיבוי)</summary>
        <label class="f-field"><span>סיסמת מנהל</span><input type="password" id="master" autocomplete="off"></label>
        <button class="btn btn-ghost btn-sm" type="button" id="master-go">כניסה</button></details>
      <a href="/" class="muted center">חזרה לאתר</a>`);
  const f = $('#login-form');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!email || !f.password.value) return renderLogin('מלאו מייל וסיסמה');
    S.lastEmail = email;
    const b = f.querySelector('[type=submit]');
    b.disabled = true;
    b.textContent = 'נכנס…';
    const r = await idFetch('/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'password', username: email, password: f.password.value }) });
    if (!r.ok) return renderLogin(idError(r));
    finishLogin(r.data.access_token);
  });
  $('#forgot').onclick = async () => {
    const email = f.email.value.trim();
    if (!email) return renderLogin('כתבו את המייל ואז לחצו ״שכחתי סיסמה״');
    S.lastEmail = email;
    const r = await idFetch('/recover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    if (!r.ok && r.status !== 404 && r.status !== 422) return renderLogin(idError(r));
    renderLogin('אם המייל רשום במערכת, נשלח אליו קישור לבחירת סיסמה חדשה.', true);
  };
  $('#master-go').onclick = async () => {
    const r = await api('login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#master').value }) });
    if (!r.ok) return renderLogin(r.data.error || 'שגיאה');
    S.content && S.dirty ? (shell(), S.retrySave && ((S.retrySave = false), save())) : start();
  };
}

/** The link in the invitation / password-reset e-mail: #invite_token=… or #recovery_token=… */
function renderSetPassword(kind, token) {
  const invite = kind === 'invite';
  app.innerHTML = loginShell(`
      <h1>${invite ? 'ברוכים הבאים! בחירת סיסמה' : 'בחירת סיסמה חדשה'}</h1>
      <p class="muted">${invite ? 'הוזמנת לנהל את אתר ממלכת הילדים. בחרו סיסמה – ובפעם הבאה נכנסים עם המייל והסיסמה.' : 'בחרו סיסמה חדשה לכניסה למערכת הניהול.'}</p>
      <label class="f-field"><span>סיסמה (לפחות 8 תווים)</span><input type="password" name="p1" dir="ltr" autocomplete="new-password" minlength="8" required autofocus></label>
      <label class="f-field"><span>הסיסמה שוב</span><input type="password" name="p2" dir="ltr" autocomplete="new-password" minlength="8" required></label>
      <p class="alert" role="alert" hidden></p>
      <button class="btn" type="submit">${invite ? 'שמירה וכניסה' : 'עדכון וכניסה'}</button>`);
  const f = $('#login-form');
  const err = (m) => { const a = $('.alert', f); a.textContent = m; a.hidden = false; f.querySelector('[type=submit]').disabled = false; };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p = f.p1.value;
    if (p.length < 8) return err('הסיסמה קצרה מדי – לפחות 8 תווים');
    if (p !== f.p2.value) return err('הסיסמאות לא זהות');
    f.querySelector('[type=submit]').disabled = true;
    let access;
    if (invite) {
      const r = await idFetch('/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, type: 'signup', password: p }) });
      if (!r.ok) return err(idError(r));
      access = r.data.access_token;
    } else {
      const r = await idFetch('/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, type: 'recovery' }) });
      if (!r.ok) return err(idError(r));
      access = r.data.access_token;
      const u = await idFetch('/user', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` }, body: JSON.stringify({ password: p }) });
      if (!u.ok) return err(idError(u));
    }
    history.replaceState(null, '', location.pathname);
    finishLogin(access);
  });
}

// ---------- shell ----------
async function start() {
  const me = await api('me').catch(() => null);
  if (!me?.ok) return renderLogin();
  if (me.data.role !== 'admin') return renderLogin('הסיסמה הזו פותחת רק את מסך הקופה (/register)');
  S.env = me.data.env;
  S.me = me.data.email || '';
  S.ai = !!me.data.ai;
  await Promise.all(['en', 'ru'].map(loadDict));
  const r = await api('content');
  S.content = r.data;
  // fields that leaked into the business details from the card-types screen (bug fixed in 0.11.4) – dropped on the next save
  for (const k of ['price', 'validMonths', 'entries']) delete S.content.settings?.[k];
  S.base = r.data.version;
  S.content.promotions ||= [];
  for (const l of Object.values(LISTS)) getPath(l.path)?.sort(byOrder);
  // one opening and one closing time per day: an old second shift becomes the day's closing time
  for (const h of S.content.hours || []) {
    if (h.close2 && (!h.close || h.close2 > h.close)) h.close = h.close2;
    delete h.open2;
    delete h.close2;
  }
  S.view = location.hash.slice(1) || 'inquiries';
  shell();
}

function shell() {
  app.innerHTML = `
    ${S.env === 'dev' ? '<div class="dev-banner">סביבת בדיקות (dev) – הנתונים כאן נפרדים מהאתר האמיתי</div>' : ''}
    ${S.content.sample ? '<div class="sample-banner">מוצג תוכן לדוגמה. אחרי השמירה הראשונה הוא הופך לתוכן של האתר.</div>' : ''}
    <div class="adm">
      <aside class="adm-side"><div class="rainbow"></div>
        <a href="/" target="_blank" class="adm-logo"><img src="/assets/img/logo.webp" alt="ממלכת הילדים – לאתר" width="719" height="267"></a>
        <nav aria-label="מסכי ניהול"><ul>${VIEWS.map(([k, l, ic]) => `<li><a href="#${k}" data-view="${k}" ${S.view === k ? 'aria-current="page"' : ''}><span aria-hidden="true">${ic}</span>${l}</a></li>`).join('')}
          <li><a href="/register" target="_blank"><span aria-hidden="true">🧾</span>מסך קופה</a></li>
          <li><button type="button" id="logout"><span aria-hidden="true">🚪</span>יציאה</button></li></ul></nav>
        ${S.me ? `<p class="adm-ver" dir="ltr" title="מחובר/ת">${esc(S.me)}</p>` : ''}<p class="adm-ver">גרסה <span dir="ltr">${VERSION}</span> · תוכן v${S.base}</p>
      </aside>
      <main class="adm-main"><div id="langbar"></div><div id="view"></div></main>
    </div>
    <div class="savebar ${S.dirty ? 'show' : ''}" role="region" aria-label="שמירה">
      <span>יש שינויים שלא נשמרו</span>
      <div class="errs" id="errs" role="alert"></div>
      <button class="btn btn-ghost btn-sm" type="button" id="discard">ביטול שינויים</button>
      <button class="btn btn-sm" type="button" id="save">שמירה ופרסום באתר</button>
    </div>`;
  app.querySelector('nav').addEventListener('click', (e) => {
    const a = e.target.closest('[data-view]');
    if (!a) return;
    S.view = a.dataset.view;
    S.edit = null;
    app.querySelectorAll('[data-view]').forEach((x) => (x === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    render();
  });
  $('#logout').onclick = async () => {
    if (S.dirty && !confirm('יש שינויים שלא נשמרו. לצאת בכל זאת?')) return;
    await api('logout', { method: 'POST' });
    renderLogin();
  };
  $('#save').onclick = save;
  $('#discard').onclick = () => {
    if (!confirm('לבטל את כל השינויים שלא נשמרו?')) return;
    S.dirty = false;
    start();
  };
  render();
}

async function save() {
  if (S.saving) return;
  S.saving = true;
  const btn = $('#save');
  btn.disabled = true;
  btn.textContent = 'שומר…';
  getPath('menu.items').forEach((x, i) => (x.order = i + 1));
  for (const l of Object.values(LISTS)) if (!l.noOrder) getPath(l.path).forEach((x, i) => (x.order = i + 1));
  let r;
  try {
    r = await api('content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: S.content, baseVersion: S.base }) });
  } catch (e) {
    // session expired (api() showed the login screen) or network error – the changes stay in memory
    if (e.message === 'unauthorized') S.retrySave = true;
    else toast('אין חיבור – השינויים לא נשמרו, נסו שוב');
    return;
  } finally {
    S.saving = false;
    btn.disabled = false;
    btn.textContent = 'שמירה ופרסום באתר';
  }
  const errs = $('#errs');
  if (!r.ok) {
    errs.innerHTML = `<strong>${esc(r.data.error || 'השמירה נכשלה')}</strong>${r.data.errors ? `<ul>${r.data.errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    return;
  }
  errs.innerHTML = '';
  S.base = r.data.version;
  S.content.version = r.data.version;
  delete S.content.sample;
  S.dirty = false;
  toast('נשמר ✓ האתר מתעדכן תוך כחצי דקה');
  shell();
}
addEventListener('beforeunload', (e) => { if (S.dirty) e.preventDefault(); });

function render() {
  // a fresh #view for every screen: listeners a screen put on the view (e.g. the business details form)
  // must not keep writing into its object from the next screen
  const old = $('#view');
  const v = old.cloneNode(false);
  old.replaceWith(v);
  langBar();
  location.hash = S.view;
  const views = { promos: () => listEditor('promos'), inquiries: viewInquiries, calendar: viewCalendar, topics: () => listEditor('topics'), events: viewEvents, menu: viewMenu, pages: viewPages, hours: viewHours, cards: viewCards, club: viewClub, settings: viewSettings };
  (views[S.view] || viewInquiries)(v);
}


// ---------- edit language: one screen, a switch at the top, and AI translation ----------
// Hebrew is the source. In English / Russian mode only the text fields are shown; each one edits
// `<field>_en` / `<field>_ru` and shows the Hebrew under it. An empty translation falls back to the site dictionary.
const EDIT_LANGS = [['he', 'עברית'], ['en', 'English'], ['ru', 'Русский']];
const LANG_NAME = { en: 'אנגלית', ru: 'רוסית' };
const DICT = {};
const TR_SKIP = new Set(['email', 'slug', 'parkingAddress']);
const MD = /^(#{1,6}\s+|[-*]\s+)/;
async function loadDict(l) {
  if (DICT[l]) return;
  DICT[l] = (await fetch(`/assets/i18n/${l}.json`).then((r) => r.json()).catch(() => ({}))).strings || {};
}
const dictT = (s, L) => (s && s.trim() ? DICT[L]?.[s.trim()] || '' : '');
/** Translation from the dictionary – whole text, or line by line (keeping "## " / "- "); '' if any line is missing. */
function fromDict(src, t, L) {
  if (t === 'tags') { const a = src.split(',').map((x) => dictT(x, L)); return a.every(Boolean) ? a.join(', ') : ''; }
  const whole = dictT(src, L);
  if (whole) return whole;
  const lines = src.split('\n');
  const out = lines.map((ln) => { if (!ln.trim()) return ln; const pre = ln.match(MD)?.[0] || ''; const tr = dictT(ln.slice(pre.length), L); return tr ? pre + tr : null; });
  return lines.length > 1 && out.every((x) => x !== null) ? out.join('\n') : '';
}
function srcOf(x, f, t) {
  if (t === 'lines') return (x[f] || []).join('\n');
  if (t === 'tags') return (x[f] || []).join(', ');
  if (t === 'extras') return (x[f] || []).map((e) => e.name).join('\n');
  return String(x[f] ?? '');
}
function curOf(x, f, t, L) {
  const v = x[`${f}_${L}`];
  if (t === 'lines') return (v || []).join('\n');
  if (t === 'tags') return (v || []).join(', ');
  if (t === 'extras') { const a = (x[f] || []).map((e) => e[`name_${L}`] || ''); return a.some(Boolean) ? a.join('\n') : ''; }
  return v || '';
}
const srcNote = (src) => `<small class="tr-src" lang="he" dir="rtl"><b>בעברית:</b> ${esc(src).replace(/\n/g, '<br>')}</small>`;
/** A stand-alone translated input (FAQ, hours notes). */
function trInput(obj, key, label, attr) {
  const L = S.editLang;
  const src = String(obj[key] || '');
  return `<span class="tr-cell"><input ${attr} dir="ltr" lang="${L}" data-tr-src="${esc(src)}" value="${esc(obj[`${key}_${L}`] || fromDict(src, '', L))}" aria-label="${esc(label)} – ${LANG_NAME[L]}">${srcNote(src)}</span>`;
}
/** Turn a rendered form into its translation form (called by bindFields). */
function applyEditLang(box, x) {
  const L = S.editLang;
  if (L === 'he') return;
  box.querySelectorAll('[data-f]').forEach((el) => {
    const f = el.dataset.f;
    const t = el.dataset.t || '';
    const textual = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text');
    if (!textual || !['', 'lines', 'tags', 'extras'].includes(t) || TR_SKIP.has(f) || el.getAttribute('dir') === 'ltr') return;
    const src = srcOf(x, f, t);
    if (!src.trim()) return;
    el.dataset.f = `${f}_${L}`;
    el.dataset.trf = f;
    el.dataset.trSrc = src;
    if (t === 'extras') el.dataset.t = 'extras-tr';
    el.value = curOf(x, f, t, L) || fromDict(src, t, L);
    el.placeholder = '';
    el.dir = 'ltr';
    el.lang = L;
    el.insertAdjacentHTML('afterend', srcNote(src));
  });
  box.querySelectorAll('.f-field, label.check, .f-head, .days-pick').forEach((fl) => { if (!fl.querySelector('[data-trf]')) fl.hidden = true; });
}
const isOpen = (x) => S.editLang !== 'he' || S.edit === x.id;

function langBar() {
  const L = S.editLang;
  document.body.classList.toggle('tr-on', L !== 'he');
  const bar = $('#langbar');
  bar.innerHTML = `<div class="langbar" role="group" aria-label="שפת העריכה">
      <span class="lb-label">שפת עריכה:</span>
      ${EDIT_LANGS.map(([k, l]) => `<button type="button" class="lb-btn" data-elang="${k}" lang="${k}" aria-pressed="${L === k}">${l}</button>`).join('')}
      ${L !== 'he' ? `<button type="button" class="btn btn-sky btn-sm lb-ai" id="ai-tr">🤖 תרגום בעזרת AI</button>` : ''}
    </div>
    ${L !== 'he' ? `<p class="lb-help">עריכת התרגום ל${LANG_NAME[L]}: מוצגים רק שדות הטקסט, והנוסח בעברית מופיע מתחת לכל שדה. ״תרגום בעזרת AI״ ממלא את השדות הריקים במסך – בדקו, תקנו אם צריך ולחצו ״שמירה ופרסום״. שדה ריק יוצג באתר בעברית.${S.ai ? '' : ' <strong>התרגום האוטומטי עדיין לא מחובר (חסר ANTHROPIC_API_KEY ב-Netlify).</strong>'}</p>` : ''}`;
  bar.onclick = (e) => {
    const b = e.target.closest('[data-elang]');
    if (b && b.dataset.elang !== S.editLang) { S.editLang = b.dataset.elang; render(); }
    if (e.target.closest('#ai-tr')) aiTranslate(e.target.closest('#ai-tr'));
  };
}
async function aiTranslate(btn) {
  const L = S.editLang;
  const all = [...$('#view').querySelectorAll('[data-tr-src]')].filter((el) => !el.closest('[hidden]') && !el.disabled);
  let els = all.filter((el) => !el.value.trim());
  if (!els.length) {
    if (!all.length) return toast('אין במסך הזה טקסטים לתרגום');
    if (!confirm('כל השדות במסך כבר מתורגמים. לתרגם מחדש את כולם (התרגום הקיים יוחלף)?')) return;
    els = all;
  }
  const texts = [...new Set(els.map((el) => el.dataset.trSrc))];
  const map = {};
  btn.disabled = true;
  btn.textContent = '🤖 מתרגם…';
  try {
    for (let i = 0; i < texts.length; i += 40) {
      const part = texts.slice(i, i + 40);
      const r = await api('translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: L, texts: part }) });
      if (!r.ok) { toast(r.data.error || 'התרגום נכשל'); break; }
      part.forEach((t, j) => (map[t] = r.data.translations[j]));
    }
  } catch { /* logged out – api() showed the login */ }
  if (S.editLang !== L || !btn.isConnected) return;
  btn.disabled = false;
  btn.textContent = '🤖 תרגום בעזרת AI';
  let n = 0;
  for (const el of els) {
    const v = map[el.dataset.trSrc];
    if (!v) continue;
    el.value = v;
    el.classList.add('tr-ai');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    n++;
  }
  if (n) toast(`תורגמו ${n} שדות ✓ בדקו ולחצו ״שמירה ופרסום״`);
}

// ---------- generic list editor ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  navigator.clipboard?.writeText(b.dataset.copy).then(() => toast('הקישור הועתק'), () => toast(b.dataset.copy));
});
function fieldHTML(key, [name, label, type], x) {
  const id = `f-${key}-${name}`;
  const v = x[name];
  const wrap = (inner) => `<label class="f-field ${['textarea', 'longtext', 'lines', 'image', 'slug'].includes(type) ? 'wide' : ''}"><span>${esc(label)}</span>${inner}</label>`;
  switch (type) {
    case 'bool': return `<label class="check wide"><input type="checkbox" data-f="${name}" data-t="bool" ${v ? 'checked' : ''}><span>${esc(label)}</span></label>`;
    case 'textarea': return wrap(`<textarea id="${id}" data-f="${name}" rows="3">${esc(v || '')}</textarea>`);
    case 'lines': return wrap(`<textarea id="${id}" data-f="${name}" data-t="lines" rows="5">${esc((v || []).join('\n'))}</textarea>`);
    case 'days': return `<div class="f-field wide"><span>${esc(label)}</span><div class="days-pick">${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map((d, i) => `<label class="day-chip"><input type="checkbox" data-day="${i}" data-dayf="${name}" ${(v || []).includes(i) ? 'checked' : ''}><span>${d}׳</span></label>`).join('')}</div></div>`;
    case 'cta': {
      const opts = [['whatsapp', 'וואטסאפ'], ['/events#book', 'בקשה לאירוע'], ['/contact', 'צור קשר'], ['nav', 'ניווט אלינו'], ['/punch-card', 'כרטיסייה'], ['/cafeteria', 'קפיטריה'], ['/afterschool', 'צהרון'], ['', 'בלי כפתור']];
      return wrap(`<select id="${id}" data-f="${name}">${opts.map(([k, l]) => `<option value="${k}" ${String(v ?? '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
    }
    case 'extras': return wrap(`<textarea id="${id}" data-f="${name}" data-t="extras" rows="4" placeholder="צלם לאירוע | 450">${esc((v || []).map((e) => `${e.name} | ${e.price}${e.perKid ? ' | לילד' : ''}`).join('\n'))}</textarea>`);
    case 'tags': return wrap(`<input id="${id}" data-f="${name}" data-t="tags" value="${esc((v || []).join(', '))}">`);
    case 'num': case 'int': return wrap(`<input id="${id}" data-f="${name}" data-t="${type}" type="number" inputmode="decimal" min="0" step="${type === 'int' ? 1 : 'any'}" value="${v ?? ''}">`);
    case 'email': return wrap(`<input id="${id}" data-f="${name}" dir="ltr" value="${esc(v || '')}">`);
    case 'date': case 'time': return wrap(`<input id="${id}" data-f="${name}" type="${type}" value="${esc(v || '')}">`);
    case 'color': return wrap(`<select id="${id}" data-f="${name}">${COLORS.map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
    case 'category': return wrap(`<select id="${id}" data-f="${name}">${S.content.menu.categories.map((c) => `<option value="${esc(c.id)}" ${v === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`);
    case 'image': return `<div class="f-field wide"><span>${esc(label)}</span>${imageField(name, v)}</div>`;
    case 'images': return `<div class="f-field wide"><span>${esc(label)}</span>${galleryField(name, v)}</div>`;
    case 'longtext': return wrap(`<textarea id="${id}" data-f="${name}" rows="10">${esc(v || '')}</textarea>`);
    case 'heading': return `<h3 class="f-head wide">${esc(label)}</h3>`;
    case 'slug': return wrap(`<input id="${id}" data-f="${name}" dir="ltr" placeholder="${esc(x.id)}" value="${esc(v || '')}">`);
    case 'counter60': case 'counter160': {
      const max = type === 'counter60' ? 60 : 160;
      const ph = name === 'seoTitle' ? x.title : x.text;
      const tag = max === 60 ? `<input id="${id}" data-f="${name}" maxlength="90" placeholder="${esc(ph || '')}" value="${esc(v || '')}">` : `<textarea id="${id}" data-f="${name}" rows="2" maxlength="300" placeholder="${esc(ph || '')}">${esc(v || '')}</textarea>`;
      return `<label class="f-field wide"><span>${esc(label)}</span>${tag}<small class="count" data-count="${name}" data-max="${max}">${(v || '').length}/${max}</small></label>`;
    }
    case 'promolink': {
      const url = `${location.origin}/promos/${encodeURIComponent(x.slug || x.id)}`;
      return `<div class="f-field wide"><span>${esc(label)}</span><div class="promo-link"><a href="${esc(url)}" target="_blank" rel="noopener" dir="ltr">${esc(decodeURI(url))}</a><button type="button" class="btn btn-ghost btn-sm" data-copy="${esc(url)}">העתקה</button></div><small class="muted">הכתובת מתעדכנת אחרי שמירה. התצוגה המקדימה ברשתות נלקחת מהשדות למעלה.</small></div>`;
    }
    default: return wrap(`<input id="${id}" data-f="${name}" value="${esc(v ?? '')}">`);
  }
}
function imageField(name, v) {
  return `<div class="img-field" data-img="${name}">
    ${v ? `<img src="${imgUrl(v, 200)}" alt="" onerror="this.src='${esc(v)}'">` : '<div class="img-empty">אין תמונה</div>'}
    <div><label class="btn btn-sky btn-sm">${v ? 'החלפת תמונה' : 'העלאת תמונה'}<input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" data-upload="${name}"></label>
    ${v ? `<button class="btn btn-ghost btn-sm" type="button" data-noimg="${name}">הסרה</button>` : ''}</div></div>`;
}
/** Several pictures: thumbnails with move / remove, and an upload button that takes many files at once. */
function galleryField(name, list = []) {
  return `<div class="gal-field" data-gal="${name}">
    ${list.length ? `<ul class="gal-list">${list.map((src, i) => `<li><img src="${imgUrl(src, 200)}" alt="תמונה ${i + 1}" onerror="this.src='${esc(src)}'">
      <span class="gal-btns"><button type="button" class="icon-mini" data-galmv="${i}" data-d="-1" aria-label="הזזה ימינה" ${i === 0 ? 'disabled' : ''}>→</button><button type="button" class="icon-mini" data-galmv="${i}" data-d="1" aria-label="הזזה שמאלה" ${i === list.length - 1 ? 'disabled' : ''}>←</button><button type="button" class="icon-mini danger" data-galdel="${i}" aria-label="מחיקת תמונה ${i + 1}">✕</button></span></li>`).join('')}</ul>` : '<p class="muted" style="margin:0 0 8px">אין עדיין תמונות נוספות.</p>'}
    <label class="btn btn-sky btn-sm">+ הוספת תמונות<input type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" data-galup="${name}"></label>
    <small class="muted" style="display:block;margin-top:6px">אפשר לבחור כמה תמונות יחד (עד 5MB לתמונה). הסדר כאן = הסדר בגלריה.</small></div>`;
}
async function upload(file) {
  if (file.size > 5 * 1024 * 1024) return toast('התמונה גדולה מ-5MB'), null;
  toast('מעלה תמונה…');
  const r = await api('upload', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
  if (!r.ok) return toast(r.data.error || 'ההעלאה נכשלה'), null;
  return r.data.url;
}
/** Wire inputs inside `box` to object `x` (live edit). */
function bindFields(box, x, onChange = () => {}) {
  applyEditLang(box, x);
  box.addEventListener('input', (e) => {
    const dc = e.target.closest('[data-dayf]');
    if (dc) {
      x[dc.dataset.dayf] = [...box.querySelectorAll(`[data-dayf="${dc.dataset.dayf}"]:checked`)].map((c) => Number(c.dataset.day));
      markDirty();
      onChange();
      return;
    }
    const el = e.target.closest('[data-f]');
    if (!el) return;
    const t = el.dataset.t;
    if (t === 'extras-tr') {
      const names = el.value.split('\n');
      (x.extras || []).forEach((ex, i) => { const n = (names[i] || '').trim(); if (n) ex[`name_${S.editLang}`] = n; else delete ex[`name_${S.editLang}`]; });
      markDirty();
      onChange();
      return;
    }
    let v = el.value;
    if (t === 'bool') v = el.checked;
    else if (t === 'num') v = el.value === '' ? null : Number(el.value);
    else if (t === 'int') v = el.value === '' ? null : Math.round(Number(el.value));
    else if (t === 'lines') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (t === 'tags') v = el.value.split(',').map((s) => s.trim()).filter(Boolean);
    else if (t === 'extras') v = el.value.split('\n').map((line) => line.split('|').map((p) => p.trim())).filter((p) => p[0]).map(([n, pr, k]) => ({ name: n, price: Number(String(pr || '0').replace(/[^\d.]/g, '')) || 0, ...(k && k.includes('ילד') ? { perKid: true } : {}) }));
    if (el.dataset.f === 'slug') v = v.trim().toLowerCase().replace(/[\s_]+/g, '-');
    x[el.dataset.f] = v;
    const cnt = box.querySelector(`[data-count="${el.dataset.f}"]`);
    if (cnt) { cnt.textContent = `${String(v).length}/${cnt.dataset.max}`; cnt.classList.toggle('over', String(v).length > Number(cnt.dataset.max)); }
    markDirty();
    onChange();
  });
  box.addEventListener('change', async (e) => {
    const g = e.target.closest('[data-galup]');
    if (g?.files.length) {
      const name = g.dataset.galup;
      for (const f of [...g.files]) {
        const u = await upload(f);
        if (u) x[name] = [...(x[name] || []), u];
      }
      markDirty();
      return (box.querySelector(`[data-gal="${name}"]`).outerHTML = galleryField(name, x[name]));
    }
    const up = e.target.closest('[data-upload]');
    if (!up?.files[0]) return;
    const url = await upload(up.files[0]);
    if (!url) return;
    x[up.dataset.upload] = url;
    markDirty();
    up.closest('.img-field').outerHTML = imageField(up.dataset.upload, url);
  });
  box.addEventListener('click', (e) => {
    const gb = e.target.closest('[data-galmv], [data-galdel]');
    if (gb) {
      const name = gb.closest('[data-gal]').dataset.gal;
      const a = [...(x[name] || [])];
      if (gb.dataset.galdel) a.splice(Number(gb.dataset.galdel), 1);
      else { const i = Number(gb.dataset.galmv), j = i + Number(gb.dataset.d); [a[i], a[j]] = [a[j], a[i]]; }
      x[name] = a;
      markDirty();
      return (gb.closest('[data-gal]').outerHTML = galleryField(name, a));
    }
    const b = e.target.closest('[data-noimg]');
    if (!b) return;
    x[b.dataset.noimg] = '';
    markDirty();
    b.closest('.img-field').outerHTML = imageField(b.dataset.noimg, '');
  });
}

function listEditor(key, root = $('#view'), heading = true) {
  const L = LISTS[key];
  const list = getPath(L.path);
  const thumb = (x) => (L.img ? (x.image ? `<img class="thumb" src="${imgUrl(x.image, 120)}" alt="" onerror="this.src='${esc(x.image)}'">` : '<span class="thumb ph">👑</span>') : '');
  const row = (x, i) => `<li class="row-item ${S.edit === x.id ? 'editing' : ''}" data-id="${esc(x.id)}">
      <div class="row-head">
        ${thumb(x)}
        <button type="button" class="row-title" data-edit="${esc(x.id)}" aria-expanded="${S.edit === x.id}"><strong>${esc(L.label(x) || '(בלי שם)')}</strong><small>${L.sub(x).filter(Boolean).map(esc).join(' · ')}</small></button>
        ${L.noOrder ? '' : `<button type="button" class="icon" data-up="${i}" aria-label="הזזה למעלה">▲</button><button type="button" class="icon" data-down="${i}" aria-label="הזזה למטה">▼</button>`}
        <button type="button" class="icon danger" data-del="${esc(x.id)}" aria-label="מחיקה">🗑</button>
      </div>
      ${isOpen(x) ? `<div class="row-form">${L.fields.map((f) => fieldHTML(key, f, x)).join('')}</div>` : ''}
    </li>`;
  const groups = L.groupBy
    ? S.content.menu.categories.map((c) => ({ title: c.name, items: list.filter((x) => x[L.groupBy] === c.id) }))
    : [{ title: '', items: list }];
  root.innerHTML = `${heading ? `<div class="view-head"><h1>${esc(L.title)}</h1><button class="btn btn-grass btn-sm" type="button" data-add>+ הוספה</button></div>` : `<div class="view-head sub"><h2>${esc(L.title)}</h2><button class="btn btn-grass btn-sm" type="button" data-add>+ הוספה</button></div>`}
    ${L.help ? `<p class="muted">${esc(L.help)}</p>` : ''}
    ${groups.map((g) => (g.items.length || !L.groupBy ? `${g.title ? `<h3 class="grp">${esc(g.title)}</h3>` : ''}<ul class="rows">${g.items.map((x) => row(x, list.indexOf(x))).join('')}</ul>` : '')).join('')}
    ${list.length ? '' : '<p class="muted">אין עדיין פריטים.</p>'}`;
  const redraw = () => listEditor(key, root, heading);
  root.onclick = (e) => {
    const t = e.target;
    if (t.closest('[data-add]')) {
      const x = L.blank();
      list.push(x);
      S.edit = x.id;
      markDirty();
      redraw();
      root.querySelector(`[data-id="${x.id}"] input, [data-id="${x.id}"] textarea`)?.focus();
      return;
    }
    const ed = t.closest('[data-edit]');
    if (ed) {
      S.edit = S.edit === ed.dataset.edit ? null : ed.dataset.edit;
      return redraw();
    }
    const up = t.closest('[data-up]');
    const dn = t.closest('[data-down]');
    if (up || dn) {
      const i = Number((up || dn).dataset[up ? 'up' : 'down']);
      const j = up ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      markDirty();
      return redraw();
    }
    const del = t.closest('[data-del]');
    if (del) {
      const x = list.find((y) => y.id === del.dataset.del);
      const can = L.canDelete ? L.canDelete(x) : true;
      if (can !== true) return toast(can);
      if (!confirm(`למחוק את "${L.label(x) || 'הפריט'}"?`)) return;
      list.splice(list.indexOf(x), 1);
      markDirty();
      return redraw();
    }
  };
  root.querySelectorAll('.row-item').forEach((open) => {
    if (!open.querySelector('.row-form')) return;
    const x = list.find((y) => y.id === open.dataset.id);
    bindFields(open.querySelector('.row-form'), x, () => {
      const head = open.querySelector('.row-title');
      head.querySelector('strong').textContent = L.label(x) || '(בלי שם)';
      head.querySelector('small').textContent = L.sub(x).filter(Boolean).join(' · ');
    });
  });
  if (S.editLang !== 'he') root.querySelectorAll('.row-item').forEach((li) => { if (!li.querySelector('[data-tr-src]')) li.hidden = true; });
}

// ---------- views ----------
function viewMenu(v) {
  v.innerHTML = '<div class="view-head"><h1>תפריט קפיטריה</h1></div><p class="muted">באתר מוצגים התמונה, השם, התיאור והמחיר. אין הזמנה אונליין – רק תצוגה.</p><div class="menu-cols"><div id="m-items"></div><div id="m-cats"></div></div>';
  listEditor('items', $('#m-items'), false);
  listEditor('categories', $('#m-cats'), false);
}

function viewPages(v) {
  v.innerHTML = '<div class="view-head"><h1>צהרון ואודות</h1></div>' + ['afterschool', 'about'].map((k) => {
    const p = S.content.pages[k];
    return `<section class="panel page-form" data-page="${k}" style="margin-bottom:22px">
      <h2>${k === 'about' ? 'עמוד אודותינו' : 'עמוד הצהרון'} <a class="muted" style="font-size:.9rem" href="/${k}" target="_blank">צפייה ←</a></h2>
      <div class="row-form">
        <label class="f-field wide"><span>כותרת</span><input data-f="title" value="${esc(p.title)}"></label>
        <label class="f-field wide"><span>פתיח</span><textarea data-f="intro" rows="2">${esc(p.intro)}</textarea></label>
        <label class="f-field wide"><span>תוכן</span><textarea data-f="body" rows="12">${esc(p.body)}</textarea>
          <small class="muted">כותרת: שורה שמתחילה ב-״## ״ · רשימה: שורות שמתחילות ב-״- ״ · שורה ריקה = פסקה חדשה</small></label>
        <div class="f-field wide"><span>תמונה</span>${imageField('image', p.image)}</div>
      </div>
      <h3>שאלות נפוצות</h3>
      <div class="faq-list">${(p.faq || []).map((f, i) => `<div class="faq-row" data-i="${i}">${S.editLang === 'he' ? `<input data-q placeholder="שאלה" value="${esc(f.q)}" aria-label="שאלה"><input data-a placeholder="תשובה" value="${esc(f.a)}" aria-label="תשובה">` : `${trInput(f, 'q', 'שאלה', 'data-q')}${trInput(f, 'a', 'תשובה', 'data-a')}`}<button type="button" class="icon danger" data-delfaq="${i}" aria-label="מחיקת שאלה">🗑</button></div>`).join('')}</div>
      <button type="button" class="btn btn-ghost btn-sm" data-addfaq>+ הוספת שאלה</button>
    </section>`;
  }).join('');
  v.querySelectorAll('.page-form').forEach((box) => {
    const p = S.content.pages[box.dataset.page];
    bindFields(box.querySelector('.row-form'), p);
    box.addEventListener('input', (e) => {
      const row = e.target.closest('.faq-row');
      if (!row) return;
      const f = p.faq[Number(row.dataset.i)];
      const sfx = S.editLang === 'he' ? '' : `_${S.editLang}`;
      f[`q${sfx}`] = row.querySelector('[data-q]').value;
      f[`a${sfx}`] = row.querySelector('[data-a]').value;
      markDirty();
    });
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-addfaq]')) {
        (p.faq ||= []).push({ q: '', a: '' });
        markDirty();
        viewPages(v);
      }
      const d = e.target.closest('[data-delfaq]');
      if (d) {
        p.faq.splice(Number(d.dataset.delfaq), 1);
        markDirty();
        viewPages(v);
      }
    });
  });
}

function viewHours(v) {
  const hours = [...S.content.hours].sort((a, b) => a.day - b.day);
  v.innerHTML = `<div class="view-head"><h1>שעות פעילות</h1></div>
    <p class="muted">שעת פתיחה ושעת סגירה לכל יום. השעות מוצגות בתחתית כל עמוד, עם ״פתוח עכשיו״.</p>
    <div class="panel" style="overflow-x:auto"><table class="hours-edit"><thead><tr><th>יום</th><th>סגור</th><th>פתיחה</th><th>סגירה</th><th>הערה</th></tr></thead><tbody>
      ${hours.map((h) => `<tr data-day="${h.day}"><th>${DAYS[h.day]}</th>
        <td><input type="checkbox" data-k="closed" ${h.closed ? 'checked' : ''} aria-label="${DAYS[h.day]} סגור"></td>
        ${['open', 'close'].map((k) => `<td><input type="time" data-k="${k}" value="${esc(h[k] || '')}" ${h.closed ? 'disabled' : ''} aria-label="${DAYS[h.day]} ${k === 'open' ? 'פתיחה' : 'סגירה'}"></td>`).join('')}
        <td>${S.editLang === 'he' ? `<input data-k="note" value="${esc(h.note || '')}" aria-label="${DAYS[h.day]} הערה">` : h.note ? trInput(h, 'note', `${DAYS[h.day]} הערה`, 'data-k="note"') : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <div id="special" style="margin-top:28px"></div>`;
  v.querySelector('.hours-edit').addEventListener('input', (e) => {
    const tr = e.target.closest('tr[data-day]');
    const h = S.content.hours.find((x) => x.day === Number(tr.dataset.day));
    const k = e.target.dataset.k;
    if (k === 'note' && S.editLang !== 'he') { h[`note_${S.editLang}`] = e.target.value; markDirty(); return; }
    h[k] = k === 'closed' ? e.target.checked : e.target.value;
    if (k === 'closed') tr.querySelectorAll('input[type=time]').forEach((i) => (i.disabled = e.target.checked));
    markDirty();
  });
  listEditor('special', $('#special'), false);
}

function viewSettings(v) {
  const s = S.content.settings;
  s.socials ||= {};
  const F = (k, label, dir = '', obj = 'settings') => `<label class="f-field"><span>${label}</span><input data-${obj === 'socials' ? 'soc' : 'f'}="${k}" ${dir ? `dir="${dir}"` : ''} value="${esc((obj === 'socials' ? s.socials : s)[k] || '')}"></label>`;
  v.innerHTML = `<div class="view-head"><h1>פרטי העסק וניווט</h1></div>
    <section class="panel"><h2>כתובת וניווט</h2><p class="muted">הכתובת משמשת את חלון הניווט (Waze / Google Maps) ואת המפה. אם הניווט לא מדויק, אפשר להדביק קישור ישיר מ-Waze או Google Maps.</p>
      <div class="row-form">
        <label class="f-field wide"><span>כתובת</span><input data-f="address" value="${esc(s.address || '')}"></label>
        ${F('wazeUrl', 'קישור Waze (רשות)', 'ltr')}${F('mapsUrl', 'קישור Google Maps (רשות)', 'ltr')}
      </div>
      <h3 style="margin:18px 0 6px">🅿️ חניה</h3>
      <p class="muted" style="margin-top:0">מוצג בתחתית האתר כשורת "חניה", עם קישור "ניווט לחניה" שפותח את אפליקציות הניווט לכתובת החניה.</p>
      <div class="row-form">
        <label class="f-field wide"><span>שורת החניה (למשל: חניון ציבורי חינם מול הכניסה)</span><input data-f="parkingNote" value="${esc(s.parkingNote || '')}"></label>
        <label class="f-field wide"><span>כתובת החניה (ריק = בלי קישור ניווט)</span><input data-f="parkingAddress" value="${esc(s.parkingAddress || '')}" placeholder="למשל: חניון גאולה כהן, קריית ים"></label>
        ${F('parkingWazeUrl', 'קישור Waze לחניה (רשות)', 'ltr')}${F('parkingMapsUrl', 'קישור Google Maps לחניה (רשות)', 'ltr')}
      </div>
      <iframe id="map-prev" title="תצוגה מקדימה של המפה" style="width:100%;height:220px;border:0;border-radius:16px;margin-top:12px" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent(s.address || '')}&z=16&hl=iw&output=embed"></iframe>
    </section>
    <section class="panel"><h2>כללי</h2><div class="row-form">
      ${F('name', 'שם העסק')}${F('tagline', 'משפט פתיחה בדף הבית')}
      <label class="f-field wide"><span>מחיר כניסה / הערה בדף הבית</span><input data-f="entryNote" value="${esc(s.entryNote || '')}"></label>
      <label class="f-field wide"><span>הודעה בראש האתר (ריק = מוסתרת)</span><input data-f="announcement" value="${esc(s.announcement || '')}" placeholder="למשל: סגורים מחר לרגל אירוע פרטי"></label>
    </div></section>
    <section class="panel"><h2>עיצוב הכרטיסייה הדיגיטלית</h2>
      <p class="muted">איך מוצגות הכניסות בכרטיסייה של הלקוח ובקופה.</p>
      <div class="row-form"><label class="f-field"><span>כל כניסה היא</span><select data-f="cardStyle">
        <option value="candy" ${(s.cardStyle || 'candy') === 'candy' ? 'selected' : ''}>🍬 סוכריה (נאכלת כשמנצלים)</option>
        <option value="balloon" ${s.cardStyle === 'balloon' ? 'selected' : ''}>🎈 בלון (מתפוצץ כשמנצלים)</option></select></label></div></section>
    <section class="panel"><h2>התקשרות ורשתות</h2><div class="row-form">
      ${F('phone', 'טלפון', 'ltr')}${F('email', 'מייל', 'ltr')}${F('whatsapp', 'מספר וואטסאפ', 'ltr')}
      <label class="f-field wide"><span>הודעת פתיחה בוואטסאפ</span><input data-f="whatsappMessage" value="${esc(s.whatsappMessage || '')}"></label>
      ${F('instagram', 'אינסטגרם', 'ltr', 'socials')}${F('facebook', 'פייסבוק', 'ltr', 'socials')}${F('tiktok', 'טיקטוק', 'ltr', 'socials')}
    </div></section>
    ${S.env === 'dev' ? '<section class="panel"><h2>סביבת בדיקות</h2><p class="muted">מעתיק לכאן את התוכן של האתר האמיתי (פרטים, שעות, אירועים, תפריט). פניות וכרטיסיות לא מועתקות.</p><button class="btn btn-ghost" type="button" id="copy-prod">העתקת התוכן מהאתר האמיתי</button></section>' : ''}`;
  bindFields(v, s);
  v.addEventListener('input', (e) => {
    if (e.target.dataset.soc) {
      s.socials[e.target.dataset.soc] = e.target.value.trim();
      markDirty();
    }
    if (e.target.dataset.f === 'address') {
      clearTimeout(viewSettings.t);
      viewSettings.t = setTimeout(() => { { const m = $('#map-prev'); if (m) m.src = `https://maps.google.com/maps?q=${encodeURIComponent(s.address)}&z=16&hl=iw&output=embed`; } }, 800);
    }
  });
  $('#copy-prod')?.addEventListener('click', async () => {
    if (!confirm('להחליף את התוכן של סביבת הבדיקות בתוכן של האתר האמיתי?')) return;
    const r = await api('copy-from-production', { method: 'POST' });
    if (!r.ok) return toast(r.data.error || 'שגיאה');
    S.dirty = false;
    toast('הועתק ✓');
    start();
  });
}

// ---------- inquiries (saved immediately) ----------
async function viewInquiries(v) {
  if (!S.inquiries) {
    v.innerHTML = '<div class="view-head"><h1>פניות</h1></div><p class="muted">טוען…</p>';
    S.inquiries = (await api('inquiries')).data.inquiries || [];
  }
  const f = (viewInquiries.f ||= { topic: '', status: '' });
  const topics = [...new Set(S.inquiries.map((i) => i.topic))];
  const byTopic = S.inquiries.filter((i) => !f.topic || i.topic === f.topic);
  const list = byTopic.filter((i) => !f.status || i.status === f.status);
  const count = (st) => byTopic.filter((i) => !st || i.status === st).length;
  const when = (iso) => new Date(iso).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const summary = (i) => [i.eventType, i.eventDate && `לתאריך ${dateIL(i.eventDate)}`, i.kids && `${i.kids} ילדים`, i.message].filter(Boolean).join(' · ');
  const stButtons = (i) => `<div class="st-btns" role="group" aria-label="שינוי סטטוס – ${esc(i.name)}">${Object.entries(INQ_STATUS).map(([k, [l, c]]) => `<button type="button" class="st-btn" data-setst="${k}" data-id="${i.id}" aria-pressed="${i.status === k}" style="--c:${c}">${l}</button>`).join('')}</div>`;
  v.innerHTML = `<div class="view-head"><h1>פניות</h1>
      <div class="filters">
        <select id="f-topic" aria-label="סינון לפי נושא"><option value="">כל הנושאים</option>${topics.map((t) => `<option ${t === f.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <button class="btn btn-ghost btn-sm" type="button" id="csv">ייצוא לאקסל</button>
        <button class="btn btn-ghost btn-sm" type="button" id="reload">רענון</button>
      </div></div>
    <div class="st-tabs" role="tablist" aria-label="סינון לפי סטטוס">
      ${[['', 'הכל'], ['new', 'חדשות'], ['in_progress', 'בטיפול'], ['closed', 'נסגרו']].map(([k, l]) => `<button type="button" role="tab" class="st-tab" data-tab="${k}" aria-selected="${f.status === k}">${l} <span>${count(k)}</span></button>`).join('')}
    </div>
    ${list.length ? `<table class="inq-table">
      <thead><tr><th>תאריך</th><th>שם</th><th>נושא</th><th>פרטים</th><th>סטטוס</th><th>שינוי סטטוס</th></tr></thead>
      <tbody>${list.map((i) => `
        <tr class="inq-row ${S.edit === i.id ? 'open' : ''} st-${i.status}">
          <td data-l="תאריך" class="nowrap">${when(i.createdAt)}</td>
          <td data-l="שם"><button type="button" class="link-btn" data-open="${i.id}" aria-expanded="${S.edit === i.id}"><strong>${esc(i.name)}</strong></button><br><a href="tel:${esc(i.phone)}" dir="ltr" class="muted">${esc(i.phone)}</a></td>
          <td data-l="נושא">${esc(i.topic)}${i.lang ? ` <small class="lang-badge" title="הפנייה נשלחה מהאתר ב${LANG_NAME[i.lang] || ''} – כדאי לענות באותה שפה">${i.lang.toUpperCase()}</small>` : ''}</td>
          <td data-l="פרטים" class="sum">${esc(summary(i))}${i.note ? `<br><small class="note">📝 ${esc(i.note)}</small>` : ''}</td>
          <td data-l="סטטוס"><span class="badge" style="background:${INQ_STATUS[i.status][1]};color:${i.status === 'in_progress' ? 'var(--ink)' : '#fff'}">${INQ_STATUS[i.status][0]}</span></td>
          <td data-l="שינוי סטטוס">${stButtons(i)}</td>
        </tr>
        ${S.edit === i.id ? `<tr class="inq-detail"><td colspan="6"><div class="inq">
          <dl>${[['טלפון', i.phone], ['מייל', i.email], ['סוג אירוע', i.eventType], ['תאריך מבוקש', i.eventDate && dateIL(i.eventDate)], ['מספר ילדים', i.kids], ['גיל', i.childAge], ['תוספות', (i.extras || []).join(', ')]].filter(([, x]) => x).map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
          ${i.message ? `<p class="msg">${esc(i.message)}</p>` : ''}
          <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-grass btn-sm" href="tel:${esc(i.phone)}">📞 חיוג</a>
            <a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/972${esc(i.phone.replace(/\D/g, '').replace(/^0/, ''))}?text=${encodeURIComponent(`היי ${i.name}, כאן ממלכת הילדים לגבי הפנייה שלך`)}">וואטסאפ</a>
            ${i.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(i.email)}">מייל</a>` : ''}
            ${i.eventDate || i.eventType ? `<button class="btn btn-sky btn-sm" type="button" data-tocal="${i.id}">📅 הוספה ליומן</button>` : ''}</p>
          <div class="row-form" style="padding:0"><label class="f-field wide"><span>הערה פנימית לצוות</span><input data-note value="${esc(i.note || '')}"></label></div>
          <p style="display:flex;gap:8px"><button class="btn btn-sm" type="button" data-upd="${i.id}">שמירת הערה</button><button class="btn btn-ghost btn-sm" type="button" data-delinq="${i.id}">מחיקת הפנייה</button></p>
        </div></td></tr>` : ''}`).join('')}
      </tbody></table>` : '<p class="muted">אין פניות להצגה.</p>'}`;
  $('#f-topic').onchange = (e) => { f.topic = e.target.value; viewInquiries(v); };
  v.querySelector('.st-tabs').onclick = (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    f.status = t.dataset.tab;
    viewInquiries(v);
  };
  $('#reload').onclick = () => { S.inquiries = null; viewInquiries(v); };
  $('#csv').onclick = () => {
    const cols = [['createdAt', 'תאריך'], ['topic', 'נושא'], ['status', 'סטטוס'], ['name', 'שם'], ['phone', 'טלפון'], ['email', 'מייל'], ['eventType', 'סוג אירוע'], ['eventDate', 'תאריך מבוקש'], ['kids', 'ילדים'], ['childAge', 'גיל'], ['message', 'הודעה'], ['note', 'הערה']];
    const q = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const csv = '﻿' + [cols.map((c) => q(c[1])).join(','), ...list.map((i) => cols.map(([k]) => q(k === 'status' ? INQ_STATUS[i.status][0] : i[k])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'inquiries.csv';
    a.click();
  };
  const table = v.querySelector('.inq-table');
  if (table) table.onclick = async (e) => {
    const sb = e.target.closest('[data-setst]');
    if (sb) {
      const i = S.inquiries.find((x) => x.id === sb.dataset.id);
      if (i.status === sb.dataset.setst) return;
      sb.closest('.st-btns').querySelectorAll('button').forEach((b) => (b.disabled = true));
      const r = await api(`inquiries/${i.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: sb.dataset.setst }) });
      if (!r.ok) { toast(r.data.error || 'שגיאה'); return viewInquiries(v); }
      Object.assign(i, r.data.inquiry);
      toast(`הסטטוס עודכן: ${INQ_STATUS[i.status][0]} ✓`);
      return viewInquiries(v);
    }
    const o = e.target.closest('[data-open]');
    if (o) { S.edit = S.edit === o.dataset.open ? null : o.dataset.open; return viewInquiries(v); }
    const u = e.target.closest('[data-upd]');
    if (u) {
      const box = u.closest('.inq');
      const r = await api(`inquiries/${u.dataset.upd}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: $('[data-note]', box).value }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      Object.assign(S.inquiries.find((x) => x.id === u.dataset.upd), r.data.inquiry);
      toast('עודכן ✓');
      return viewInquiries(v);
    }
    const tc = e.target.closest('[data-tocal]');
    if (tc) {
      const i = S.inquiries.find((x) => x.id === tc.dataset.tocal);
      const type = S.content.eventTypes.find((t) => t.id === i.eventTypeId || t.name === i.eventType);
      const date = i.eventDate || todayISO();
      S.view = 'calendar';
      CAL.month = date.slice(0, 7);
      CAL.sel = date;
      CAL.edit = null;
      shell(); // draws the calendar (async) – wait for the day panel, then open the form in it
      for (let t = 0; t < 50 && !$('#bk-form'); t++) await new Promise((r) => setTimeout(r, 100));
      await openBooking($('#view'), null, date);
      // prefill from the inquiry, then let the staff complete and save
      const set = (k, val) => { const el = document.querySelector(`[data-bk="${k}"]`); if (el && val != null) { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); } };
      set('eventTypeId', type?.id ?? '');
      set('name', i.name); set('phone', i.phone); set('email', i.email); set('childAge', i.childAge); set('kids', i.kids);
      set('notes', [i.message, i.note].filter(Boolean).join('\n'));
      (i.extras || []).forEach((n) => { const c = document.querySelector(`[data-extra="${CSS.escape(n)}"]`); if (c) { c.checked = true; c.dispatchEvent(new Event('input', { bubbles: true })); } });
      return;
    }
    const d = e.target.closest('[data-delinq]');
    if (d && confirm('למחוק את הפנייה לצמיתות?')) {
      const r = await api(`inquiries/${d.dataset.delinq}`, { method: 'DELETE' });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      S.inquiries = S.inquiries.filter((x) => x.id !== d.dataset.delinq);
      viewInquiries(v);
    }
  };
}

// ---------- punch cards ----------
async function viewCards(v) {
  v.innerHTML = `<div class="view-head"><h1>כרטיסיות</h1><a class="btn btn-sm" href="/register" target="_blank">🧾 למסך הקופה</a></div>
    <p class="muted">ניקוב, טעינה ולקוחות חדשים – במסך הקופה (/register), עם סיסמת הקופה או סיסמת הניהול. כאן: סוגי הכרטיסיות ורשימת הלקוחות.</p>
    <div id="ctypes"></div>
    <div class="view-head sub" style="margin-top:28px"><h2>לקוחות</h2><input class="input" id="c-q" placeholder="חיפוש שם / טלפון / מספר" style="max-width:260px"></div>
    <div id="clist"><p class="muted">טוען…</p></div>`;
  listEditor('cardTypes', $('#ctypes'), false);
  if (!S.cards) S.cards = (await api('cards')).data.cards || [];
  const draw = () => {
    const q = $('#c-q').value.trim().toLowerCase();
    const list = S.cards.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q.replace(/\D/g, '') || '~') || c.short === q);
    $('#clist').innerHTML = list.length ? `<ul class="rows">${list.map((c) => `<li class="row-item ${S.edit === c.token ? 'editing' : ''}">
      <div class="row-head"><span class="badge" style="background:${c.finished ? '#ccc' : 'var(--grass)'}">${c.finished ? 'נוצלה' : `${c.remaining}/${c.total}`}</span>
        <button type="button" class="row-title" data-card="${c.token}"><strong>${esc(c.name)} · <span dir="ltr">${esc(c.phone)}</span></strong><small>#${esc(c.short)} · ${c.expires ? `תוקף ${dateIL(c.expires)}` : ''}${c.expired ? ' (פג)' : ''}${c.lastVisit ? ` · ביקור אחרון ${new Date(c.lastVisit).toLocaleDateString('he-IL')}` : ''}</small></button></div>
      ${S.edit === c.token ? `<div class="inq" style="text-align:center">${entriesHTML(c, S.content.settings.cardStyle || 'candy')}
        <div class="row-form" style="text-align:start"><label class="f-field"><span>תיקון ידני – כניסות שנשארו</span><input type="number" min="0" data-rem value="${c.remaining}"></label>
          <label class="f-field"><span>תוקף</span><input type="date" data-exp value="${esc(c.expires || '')}"></label>
          <label class="f-field wide"><span>הערה לתיקון</span><input data-adjnote></label></div>
        <p style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn btn-sm" type="button" data-adj="${c.token}">שמירת תיקון</button>
          <a class="btn btn-ghost btn-sm" href="/k/${c.token}" target="_blank">פתיחת הכרטיסייה</a>
          <button class="btn btn-ghost btn-sm" type="button" data-delcard="${c.token}">מחיקה (בקשת פרטיות)</button></p>
        <div class="pc-cancel" style="text-align:start"><h3>ניקובים</h3>${c.uses?.length ? `<ul>${c.uses.map((u) => `<li><span>🎉 ${u.n === 1 ? 'כניסה אחת' : `${u.n} ילדים`} · ${new Date(u.at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>${c.renewedTo ? '' : `<button class="btn btn-ghost btn-sm" type="button" data-cancelpc="${c.token}" data-at="${esc(u.at)}">↩ ביטול ניקוב</button>`}</li>`).join('')}</ul>` : '<p class="muted">אין ניקובים.</p>'}</div></div>` : ''}</li>`).join('')}</ul>` : '<p class="muted">אין כרטיסיות.</p>';
  };
  $('#c-q').oninput = draw;
  $('#clist').onclick = async (e) => {
    const o = e.target.closest('[data-card]');
    if (o) { S.edit = S.edit === o.dataset.card ? null : o.dataset.card; return draw(); }
    const a = e.target.closest('[data-adj]');
    if (a) {
      const box = a.closest('.inq');
      const r = await api(`cards/${a.dataset.adj}/adjust`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remaining: Number($('[data-rem]', box).value), expires: $('[data-exp]', box).value, note: $('[data-adjnote]', box).value }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      S.cards = S.cards.map((c) => (c.token === a.dataset.adj ? r.data.card : c));
      toast('נשמר ✓');
      return draw();
    }
    const x = e.target.closest('[data-cancelpc]');
    if (x) {
      if (!confirm('לבטל את הניקוב? הכניסות יחזרו לכרטיסייה.')) return;
      const r = await api(`cards/${x.dataset.cancelpc}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ at: x.dataset.at }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      S.cards = S.cards.map((c) => (c.token === x.dataset.cancelpc ? r.data.card : c));
      toast(`הניקוב בוטל ✓ נשארו ${r.data.card.remaining}`);
      return draw();
    }
    const d = e.target.closest('[data-delcard]');
    if (d && confirm('למחוק את הכרטיסייה ואת פרטי הלקוח לצמיתות?')) {
      const r = await api(`cards/${d.dataset.delcard}`, { method: 'DELETE' });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      S.cards = S.cards.filter((c) => c.token !== d.dataset.delcard);
      draw();
    }
  };
  draw();
}

// ---------- customer club: members, punch card for a member, newsletters ----------
async function viewClub(v) {
  const club = (S.content.club ||= { enabled: true, title: 'מועדון הלקוחות של ממלכת הילדים', text: 'מצטרפים בחינם ומקבלים ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה – ישר למייל.', perks: '🎁 הטבת הצטרפות בביקור הבא\n🎂 הפתעה ליום ההולדת של הילד/ה\n🔥 מבצעים לחברי המועדון בלבד', welcome: 'שמחים שהצטרפתם! מעכשיו תקבלו ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה.' });
  S.nl ||= { subject: '', text: '', image: '', test: '' };
  S.clubTab ||= 'active';
  v.innerHTML = `<div class="view-head"><h1>מועדון לקוחות</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-ghost btn-sm" href="/club" target="_blank">👀 עמוד ההצטרפות</a><button class="btn btn-ghost btn-sm" type="button" id="club-csv">⬇️ ייצוא לאקסל (CSV)</button></div></div>
    <p class="muted">לקוחות מצטרפים בעמוד ‎/club ובתחתית כל עמוד באתר. מכאן אפשר לשלוח להם מיילים, ולפתוח כרטיסייה לחבר מועדון בלחיצה.</p>
    <div id="club-mail-note"></div>
    <section class="panel"><h2>החברים</h2>
      <div class="club-tools"><div class="tabs" role="tablist">
        ${[['active', 'פעילים'], ['removed', 'הוסרו מהדיוור'], ['all', 'הכול']].map(([k, l]) => `<button type="button" role="tab" class="tab ${S.clubTab === k ? 'on' : ''}" data-ctab="${k}" aria-selected="${S.clubTab === k}">${l} <span data-ccount="${k}"></span></button>`).join('')}
      </div><input class="input" id="club-q" placeholder="חיפוש שם / מייל / נייד" style="max-width:260px"></div>
      <div id="club-list"><p class="muted">טוען…</p></div>
    </section>
    <section class="panel" id="nl-box"><details class="nl-fold" ${S.nlOpen ? 'open' : ''}><summary><h2>💌 שליחת מייל לחברי המועדון</h2><span class="nl-fold-hint">${S.nlOpen ? 'מזעור ▲' : 'פתיחה ▼'}</span></summary>
      <p class="muted">נשלח לחברים <strong>הפעילים שמסומנים</strong> ברשימה למעלה. לפי החוק הנושא מתחיל ב"פרסומת:" ובתחתית כל מייל יש קישור הסרה – זה נעשה אוטומטית. כדאי לשלוח קודם בדיקה לעצמכם.</p>
      <div class="row-form">
        <label class="f-field wide"><span>נושא המייל</span><input data-nl="subject" maxlength="120" value="${esc(S.nl.subject)}" placeholder="למשל: חנוכה בממלכה – 1+1 על כניסות!"></label>
        <label class="f-field wide"><span>התוכן (שורה ריקה = פסקה חדשה · שורה שהיא רק קישור תהפוך לכפתור)</span><textarea data-nl="text" rows="8" maxlength="8000">${esc(S.nl.text)}</textarea></label>
        <div class="f-field wide"><span>תמונה בראש המייל (רשות)</span><div class="img-field">${S.nl.image ? `<img src="${imgUrl(S.nl.image, 200)}" alt="">` : '<div class="img-empty">אין תמונה</div>'}
          <div><label class="btn btn-sky btn-sm">${S.nl.image ? 'החלפת תמונה' : 'העלאת תמונה'}<input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" id="nl-img"></label>${S.nl.image ? ' <button class="btn btn-ghost btn-sm" type="button" id="nl-noimg">הסרה</button>' : ''}</div></div></div>
        <label class="f-field"><span>מייל לבדיקה</span><input data-nl="test" type="email" dir="ltr" value="${esc(S.nl.test)}" placeholder="you@example.com"></label>
      </div>
      <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost" type="button" id="nl-test">📨 שליחת בדיקה</button><button class="btn" type="button" id="nl-send">🚀 שליחה למסומנים (<span id="nl-n">0</span>)</button></p>
      <details style="margin-top:8px"><summary>מיילים שנשלחו</summary><div id="nl-hist" class="muted">טוען…</div></details>
    </details></section>
    <section class="panel"><h2>עמוד ההצטרפות ומייל הברוכים הבאים</h2>
      <div class="row-form">
        <label class="check wide"><input type="checkbox" data-f="enabled" data-t="bool" ${club.enabled !== false ? 'checked' : ''}><span>להציג את המועדון באתר (עמוד ‎/club והזמנה בתחתית האתר)</span></label>
        <label class="f-field wide"><span>כותרת העמוד</span><input data-f="title" value="${esc(club.title || '')}"></label>
        <label class="f-field wide"><span>טקסט פתיחה</span><textarea data-f="text" rows="2">${esc(club.text || '')}</textarea></label>
        <label class="f-field wide"><span>ההטבות (שורה לכל הטבה)</span><textarea data-f="perks" rows="4">${esc(club.perks || '')}</textarea></label>
        <label class="f-field wide"><span>טקסט במייל "ברוכים הבאים" (נשלח אוטומטית למצטרפים חדשים)</span><textarea data-f="welcome" rows="2">${esc(club.welcome || '')}</textarea></label>
      </div><p class="muted" style="margin:0">השינויים כאן נשמרים בכפתור "שמירה ופרסום באתר".</p></section>`;
  bindFields(v.querySelectorAll('section.panel')[2], club);
  const sel = (S.clubSel ||= new Set());
  const r = await api('club');
  if (!r.ok) { $('#club-list').innerHTML = `<p class="alert">${esc(r.data.error || 'שגיאה')}</p>`; return; }
  S.club = r.data.members || [];
  $('#club-mail-note').innerHTML = r.data.mail ? '' : '<p class="alert warn">שליחת מיילים עוד לא מחוברת: צריך להגדיר ב-Netlify את BREVO_API_KEY ואת MAIL_FROM (כתובת שולח מאומתת ב-Brevo). עד אז ההצטרפות עובדת, אבל מיילים לא נשלחים.</p>';
  const types = (S.content.cardTypes || []).filter((t) => t.active !== false);
  const fmtD = (d) => (d ? new Date(d).toLocaleDateString('he-IL') : '');
  const SRC = { form: 'אתר', register: 'קופה' };
  const visible = () => {
    const q = $('#club-q').value.trim().toLowerCase();
    const dq = q.replace(/\D/g, '');
    return S.club.filter((m) => (S.clubTab === 'all' || m.status === S.clubTab) && (!q || (m.name || '').toLowerCase().includes(q) || (m.email || '').includes(q) || (dq.length >= 3 && (m.phone || '').includes(dq))));
  };
  const draw = () => {
    for (const k of ['active', 'removed', 'all']) { const el = v.querySelector(`[data-ccount="${k}"]`); if (el) el.textContent = `(${S.club.filter((m) => k === 'all' || m.status === k).length})`; }
    const list = visible();
    const allOn = list.length && list.every((m) => sel.has(m.id));
    $('#club-list').innerHTML = list.length ? `<div style="overflow-x:auto"><table class="inq-table club-table"><thead><tr>
      <th><input type="checkbox" id="club-all" aria-label="סימון הכול" ${allOn ? 'checked' : ''}></th><th>שם</th><th>מייל</th><th>נייד</th><th>הצטרפות</th><th>כרטיסייה</th><th></th></tr></thead><tbody>
      ${list.map((m) => `<tr class="inq-row ${m.status === 'removed' ? 'muted-row' : ''}">
        <td><input type="checkbox" data-sel="${m.id}" ${sel.has(m.id) ? 'checked' : ''} aria-label="סימון ${esc(m.name)}"></td>
        <td><strong>${esc(m.name)}</strong>${m.lang && m.lang !== 'he' ? ` <small class="lang-badge" title="הצטרף/ה מהאתר ב${LANG_NAME[m.lang] || ''}">${m.lang.toUpperCase()}</small>` : ''}${m.childBirthday ? `<br><small class="muted">🎂 יום הולדת לילד/ה: ${fmtD(m.childBirthday)}</small>` : ''}${m.status === 'removed' ? '<br><small class="badge-off">הוסר/ה מהדיוור</small>' : ''}</td>
        <td dir="ltr" style="text-align:start"><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></td>
        <td><span dir="ltr">${esc(m.phone || '—')}</span></td>
        <td>${fmtD(m.joinedAt)}<br><small class="muted">${esc(SRC[String(m.source || '').replace(/-.*/, '')] || m.source || '')}</small></td>
        <td>${m.card && !m.card.finished ? `<a href="/k/${m.card.token}" target="_blank" class="card-chip">🎟️ #${esc(m.card.short)} · ${m.card.remaining}/${m.card.total}</a>` : `${m.card ? `<a href="/k/${m.card.token}" target="_blank" class="card-chip done">#${esc(m.card.short)} נוצלה</a><br>` : ''}<button type="button" class="btn btn-sm" data-mkcard="${m.id}">${m.card ? '🔄 חידוש כרטיסייה' : '➕ יצירת כרטיסייה'}</button>`}</td>
        <td style="white-space:nowrap">${m.status === 'active' ? `<button type="button" class="btn btn-ghost btn-sm" data-cst="${m.id}" data-to="removed">הסרה מהדיוור</button>` : `<button type="button" class="btn btn-ghost btn-sm" data-cst="${m.id}" data-to="active">החזרה</button>`}
          <button type="button" class="icon-x" data-cdel="${m.id}" title="מחיקה לצמיתות (בקשת פרטיות)" aria-label="מחיקת ${esc(m.name)}">🗑️</button></td></tr>
        ${S.mk === m.id ? `<tr class="mk-row"><td colspan="7"><div class="mk-box">
          ${types.length ? `<label class="f-field"><span>סוג הכרטיסייה</span><select id="mk-type">${types.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} – ${t.entries} כניסות · ${Number(t.price).toLocaleString('he-IL')} ₪</option>`).join('')}</select></label>
          ${m.phone ? '' : '<label class="f-field"><span>נייד (חובה לכרטיסייה)</span><input id="mk-phone" type="tel" dir="ltr" inputmode="tel" placeholder="05XXXXXXXX"></label>'}
          <button type="button" class="btn" data-mkgo="${m.id}">יצירת הכרטיסייה</button><button type="button" class="btn btn-ghost" data-mkcancel>ביטול</button>` : '<p class="muted">אין סוגי כרטיסיות פעילים – מוסיפים במסך "כרטיסיות".</p>'}
          <div id="mk-res"></div></div></td></tr>` : ''}`).join('')}
      </tbody></table></div>` : `<p class="muted">${S.club.length ? 'אין תוצאות.' : 'עדיין אין חברים במועדון. שתפו את הקישור לעמוד ההצטרפות: ' + esc(location.origin) + '/club'}</p>`;
    $('#nl-n').textContent = S.club.filter((m) => sel.has(m.id) && m.status === 'active').length;
  };
  $('#club-q').oninput = draw;
  v.querySelector('.tabs').onclick = (e) => { const t = e.target.closest('[data-ctab]'); if (!t) return; S.clubTab = t.dataset.ctab; v.querySelectorAll('[data-ctab]').forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); }); draw(); };
  const listBox = $('#club-list');
  listBox.onchange = (e) => {
    if (e.target.id === 'club-all') { visible().forEach((m) => (e.target.checked ? sel.add(m.id) : sel.delete(m.id))); return draw(); }
    const c = e.target.closest('[data-sel]');
    if (c) { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); $('#nl-n').textContent = S.club.filter((m) => sel.has(m.id) && m.status === 'active').length; }
  };
  listBox.onclick = async (e) => {
    const mk = e.target.closest('[data-mkcard]');
    if (mk) { S.mk = mk.dataset.mkcard; return draw(); }
    if (e.target.closest('[data-mkcancel]')) { S.mk = null; return draw(); }
    const go = e.target.closest('[data-mkgo]');
    if (go) {
      go.disabled = true;
      const res = await api(`club/${go.dataset.mkgo}/card`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ typeId: $('#mk-type').value, phone: $('#mk-phone')?.value || '' }) });
      go.disabled = false;
      if (!res.ok) { $('#mk-res').innerHTML = `<p class="alert">${esc(res.data.error || 'שגיאה')}</p>`; return; }
      const card = res.data.card;
      const m = S.club.find((x) => x.id === go.dataset.mkgo);
      m.phone = card.phone;
      m.card = { token: card.token, short: card.short, remaining: card.remaining, total: card.total, finished: false };
      S.cards = null; // the cards screen reloads its list
      const link = `${location.origin}/k/${card.token}`;
      const wa = `https://wa.me/972${card.phone.slice(1)}?text=${encodeURIComponent(`היי ${m.name.split(' ')[0]}, הנה הכרטיסייה הדיגיטלית שלך ב${S.content.settings.name || 'ממלכת הילדים'} 🎟️\n${link}\nמציגים את הקוד בכניסה ונהנים!`)}`;
      $('#mk-res').innerHTML = `<p class="ok-box">✓ ${res.data.renewed ? 'נפתחה כרטיסייה חדשה (הקודמת נגמרה)' : 'הכרטיסייה נוצרה'} · #${esc(card.short)} · ${card.remaining} כניסות</p>
        <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-sm" href="${esc(wa)}" target="_blank" rel="noopener">שליחת הקישור בוואטסאפ</a><a class="btn btn-ghost btn-sm" href="/k/${card.token}" target="_blank">פתיחת הכרטיסייה</a><button type="button" class="btn btn-ghost btn-sm" data-mkcancel>סגירה</button></p>`;
      return;
    }
    const st = e.target.closest('[data-cst]');
    if (st) {
      const res = await api(`club/${st.dataset.cst}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: st.dataset.to }) });
      if (!res.ok) return toast(res.data.error || 'שגיאה');
      Object.assign(S.club.find((x) => x.id === st.dataset.cst), { status: res.data.member.status });
      return draw();
    }
    const del = e.target.closest('[data-cdel]');
    if (del && confirm('למחוק את חבר/ת המועדון לצמיתות? (הכרטיסייה, אם יש, נשארת)')) {
      const res = await api(`club/${del.dataset.cdel}`, { method: 'DELETE' });
      if (!res.ok) return toast(res.data.error || 'שגיאה');
      S.club = S.club.filter((x) => x.id !== del.dataset.cdel);
      sel.delete(del.dataset.cdel);
      draw();
    }
  };
  // newsletter
  const nlBox = $('#nl-box');
  const fold = nlBox.querySelector('.nl-fold');
  fold.addEventListener('toggle', () => { S.nlOpen = fold.open; fold.querySelector('.nl-fold-hint').textContent = fold.open ? 'מזעור ▲' : 'פתיחה ▼'; });
  nlBox.addEventListener('input', (e) => { const k = e.target.dataset.nl; if (k) S.nl[k] = e.target.value; });
  // English / Russian version of the mail (members who joined from /en or /ru get it; the rest get the Hebrew)
  if (S.editLang !== 'he') {
    const L = S.editLang;
    nlBox.querySelectorAll('[data-nl="subject"], [data-nl="text"]').forEach((el) => {
      const k = el.dataset.nl;
      el.dataset.nl = `${k}_${L}`;
      el.value = S.nl[`${k}_${L}`] || '';
      el.placeholder = '';
      el.dir = 'ltr';
      el.lang = L;
      if (S.nl[k]) el.dataset.trSrc = S.nl[k];
      el.insertAdjacentHTML('afterend', S.nl[k] ? srcNote(S.nl[k]) : '<small class="tr-src">כתבו קודם את המייל בעברית</small>');
    });
    nlBox.querySelector('h2').insertAdjacentHTML('afterend', `<p class="lb-help">הגרסה ב${LANG_NAME[L]} תישלח לחברים שהצטרפו מהאתר ב${LANG_NAME[L]} (מסומנים ${L.toUpperCase()} ברשימה). בלי גרסה – הם יקבלו את המייל בעברית. ״שליחת בדיקה״ שולחת את הגרסה ב${LANG_NAME[L]}.</p>`);
  }
  $('#nl-img').onchange = async (e) => { const url = e.target.files[0] && (await upload(e.target.files[0])); if (url) { S.nl.image = url; viewClub(v); } };
  if ($('#nl-noimg')) $('#nl-noimg').onclick = () => { S.nl.image = ''; viewClub(v); };
  const send = async (test) => {
    const ids = S.club.filter((m) => sel.has(m.id) && m.status === 'active').map((m) => m.id);
    if (!test) {
      if (!ids.length) return toast('סמנו ברשימה את החברים שיקבלו את המייל');
      if (!confirm(`לשלוח את המייל ל-${ids.length} חברי מועדון?`)) return;
    }
    const b = test ? $('#nl-test') : $('#nl-send');
    b.disabled = true;
    const res = await api(test ? 'club/newsletter/test' : 'club/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: S.nl.subject, text: S.nl.text, subject_en: S.nl.subject_en, text_en: S.nl.text_en, subject_ru: S.nl.subject_ru, text_ru: S.nl.text_ru, image: S.nl.image, email: S.nl.test, lang: S.editLang, ids }) });
    b.disabled = false;
    if (!res.ok) return toast(res.data.error || 'השליחה נכשלה');
    if (test) return toast(`נשלחה בדיקה ל-${S.nl.test} ✓`);
    toast(`נשלח ל-${res.data.sent} חברים ✓${res.data.failed ? ` · ${res.data.failed} נכשלו` : ''}`);
    loadHist();
  };
  $('#nl-test').onclick = () => send(true);
  $('#nl-send').onclick = () => send(false);
  const loadHist = async () => {
    const h = await api('club/newsletters');
    const list = h.data.newsletters || [];
    $('#nl-hist').innerHTML = list.length ? `<ul>${list.map((n) => `<li>${new Date(n.at).toLocaleString('he-IL')} · <strong>${esc(n.subject)}</strong> · נשלח ל-${n.sent}${n.failed ? ` (${n.failed} נכשלו)` : ''}</li>`).join('')}</ul>` : 'עוד לא נשלחו מיילים.';
  };
  loadHist();
  $('#club-csv').onclick = () => {
    const rows = [['שם', 'מייל', 'נייד', 'יום הולדת ילד/ה', 'הצטרפות', 'סטטוס', 'כרטיסייה', 'שפה'], ...S.club.map((m) => [m.name, m.email, m.phone || '', m.childBirthday || '', (m.joinedAt || '').slice(0, 10), m.status === 'active' ? 'פעיל' : 'הוסר', m.card ? '#' + m.card.short : '', (m.lang || 'he').toUpperCase()])];
    const csv = '\ufeff' + rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `club-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  draw();
}

const tok = location.hash.match(/^#(invite|recovery)_token=([^&]+)/);
if (tok) renderSetPassword(tok[1], decodeURIComponent(tok[2]));
else start();

// ---------- event types + calendar rules ----------
function viewEvents(v) {
  const r = (S.content.eventRules ||= { maxPerDay: 2, minDaysAhead: 2, maxMonthsAhead: 6 });
  v.innerHTML = `<div id="ev-list"></div>
    <section class="panel" style="margin-top:24px"><h2>הגדרות יומן והזמנות</h2>
      <p class="muted">משפיע על בדיקת הזמינות באתר. תאריך נחשב "מלא" כשיש בו מספר האירועים המאושרים שנקבע כאן. תאריכים נעולים – ביומן האירועים.</p>
      <div class="row-form">
        <label class="f-field"><span>מקסימום אירועים מאושרים ביום</span><input type="number" min="1" data-f="maxPerDay" data-t="int" value="${r.maxPerDay ?? 2}"></label>
        <label class="f-field"><span>כמה ימים מראש לפחות אפשר לבקש</span><input type="number" min="0" data-f="minDaysAhead" data-t="int" value="${r.minDaysAhead ?? 2}"></label>
        <label class="f-field"><span>עד כמה חודשים קדימה</span><input type="number" min="1" data-f="maxMonthsAhead" data-t="int" value="${r.maxMonthsAhead ?? 6}"></label>
      </div></section>`;
  listEditor('events', $('#ev-list'));
  bindFields(v.querySelector('section.panel'), r);
}

// ---------- event calendar (saved immediately) ----------
const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const BK_COLOR = { pending: 'var(--sun)', confirmed: 'var(--grass)', cancelled: '#bbb' };
const CAL = { month: null, sel: null, data: null, edit: null };
const ymd = (d) => d.toISOString().slice(0, 10);
const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });

async function loadCalendar() {
  const [y, m] = CAL.month.split('-').map(Number);
  const from = `${CAL.month}-01`;
  const to = ymd(new Date(Date.UTC(y, m, 0)));
  CAL.data = (await api(`calendar?from=${from}&to=${to}`)).data;
}

async function viewCalendar(v, keepData = false) {
  CAL.month ||= todayISO().slice(0, 7);
  if (!keepData || !CAL.data) {
    v.innerHTML = '<div class="view-head"><h1>יומן אירועים</h1></div><p class="muted">טוען…</p>';
    await loadCalendar();
  }
  const d = CAL.data;
  const [y, m] = CAL.month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = todayISO();
  const cells = [];
  for (let i = 0; i < first.getUTCDay(); i++) cells.push('<div class="cal-cell empty"></div>');
  for (let n = 1; n <= days; n++) {
    const date = `${CAL.month}-${String(n).padStart(2, '0')}`;
    const list = d.bookings.filter((b) => b.date === date);
    const block = d.blocks.find((b) => b.date === date);
    const st = d.days[date];
    const active = list.filter((b) => b.status !== 'cancelled');
    cells.push(`<button type="button" class="cal-cell ${date === today ? 'today' : ''} ${date === CAL.sel ? 'sel' : ''} ${block ? 'blocked' : ''} ${st === 'full' ? 'full' : ''} ${date < today ? 'pastday' : ''}" data-day="${date}" aria-label="${n} ב${HE_MONTHS[m - 1]}${active.length ? `, ${active.length} אירועים` : ''}${block ? ', נעול' : ''}">
      <span class="cal-n">${n}${block ? ' 🔒' : ''}</span>
      ${st === 'full' ? '<span class="cal-tag">מלא</span>' : ''}
      <span class="cal-items">${list.map((b) => `<span class="cal-ev" style="border-color:${BK_COLOR[b.status]}">${esc(b.start || '')} ${esc(b.childName || b.name)}${b.kids ? ` · ${b.kids}` : ''}</span>`).join('')}</span>
      ${active.length ? `<span class="cal-count">${active.length}</span>` : ''}
    </button>`);
  }
  const mList = d.bookings.filter((b) => b.status !== 'cancelled');
  v.innerHTML = `<div class="view-head"><h1>יומן אירועים</h1>
      <div class="filters"><button class="btn btn-ghost btn-sm" type="button" data-mon="-1" aria-label="חודש קודם">→</button>
        <strong style="min-width:120px;text-align:center;align-self:center">${HE_MONTHS[m - 1]} ${y}</strong>
        <button class="btn btn-ghost btn-sm" type="button" data-mon="1" aria-label="חודש הבא">←</button>
        <button class="btn btn-ghost btn-sm" type="button" data-mon="0">היום</button>
        <button class="btn btn-sm" type="button" data-lockpanel aria-expanded="${!!CAL.lockOpen}">🔒 נעילת תאריך</button>
        <button class="btn btn-grass btn-sm" type="button" data-new="${CAL.sel || today}">+ אירוע</button></div></div>
    <div id="lock-panel"></div>
    <p class="muted" style="margin-top:0">${mList.length} אירועים החודש · <span class="lg" style="--c:var(--grass)">מאושר</span> <span class="lg" style="--c:var(--sun)">ממתין</span> <span class="lg" style="--c:#bbb">בוטל</span> · 🔒 נעול להזמנות · "מלא" = הגיע למקסימום האירועים ביום (הגדרות ← אירועים)</p>
    <div class="cal-grid" role="grid">${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map((x) => `<div class="cal-h">${x}׳</div>`).join('')}${cells.join('')}</div>
    <div id="day"></div>`;
  v.querySelector('.view-head').onclick = async (e) => {
    if (e.target.closest('[data-lockpanel]')) { CAL.lockOpen = !CAL.lockOpen; return viewCalendar(v, true); }
    const b = e.target.closest('[data-mon],[data-new]');
    if (!b) return;
    if (b.dataset.new) return openBooking(v, null, b.dataset.new);
    const k = Number(b.dataset.mon);
    if (k === 0) CAL.month = today.slice(0, 7);
    else {
      const nm = new Date(Date.UTC(y, m - 1 + k, 1));
      CAL.month = ymd(nm).slice(0, 7);
    }
    CAL.sel = null;
    CAL.edit = null;
    viewCalendar(v);
  };
  v.querySelector('.cal-grid').onclick = (e) => {
    const c = e.target.closest('[data-day]');
    if (!c) return;
    CAL.sel = c.dataset.day;
    CAL.edit = null;
    viewCalendar(v, true);
  };
  if (CAL.sel) dayPanel(v);
  if (CAL.lockOpen) lockPanel(v);
}

/** Lock a date (or a range) for bookings, and the list of upcoming locked dates. */
async function lockPanel(v) {
  const box = $('#lock-panel');
  const today = todayISO();
  const from = CAL.sel && CAL.sel >= today ? CAL.sel : today;
  box.innerHTML = `<section class="panel lock-panel"><h2>🔒 נעילת תאריך להזמנות</h2>
    <p class="muted" style="margin-top:0">בתאריך נעול אי אפשר לבקש אירוע באתר (אירועים שכבר קיימים נשארים). לטווח – ממלאים גם ״עד תאריך״.</p>
    <div class="row-form">
      <label class="f-field"><span>תאריך</span><input type="date" id="lk-from" min="${today}" value="${from}"></label>
      <label class="f-field"><span>עד תאריך (רשות)</span><input type="date" id="lk-to" min="${today}"></label>
      <label class="f-field wide"><span>סיבה (רשות, לשימוש פנימי)</span><input id="lk-reason" maxlength="120" placeholder="למשל: אירוע פרטי / חג / שיפוץ"></label>
    </div>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="lk-go">🔒 נעילה</button><button class="btn btn-ghost" type="button" id="lk-close">סגירה</button></p>
    <h3>תאריכים נעולים מהיום והלאה</h3><div id="lk-list" class="muted">טוען…</div></section>`;
  const post = (body) => api('calendar/block', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const refresh = async (msg) => { toast(msg); await loadCalendar(); viewCalendar(v, true); };
  $('#lk-close').onclick = () => { CAL.lockOpen = false; viewCalendar(v, true); };
  $('#lk-go').onclick = async () => {
    const date = $('#lk-from').value;
    const to = $('#lk-to').value;
    if (!date) return toast('בחרו תאריך');
    if (to && to < date) return toast('״עד תאריך״ לפני התאריך הראשון');
    const r = await post({ date, to: to && to !== date ? to : '', blocked: true, reason: $('#lk-reason').value });
    if (!r.ok) return toast(r.data.error || 'שגיאה');
    refresh(to && to !== date ? `נעול מ-${dateIL(date)} עד ${dateIL(to)} ✓` : `${dateIL(date)} ננעל ✓`);
  };
  const r = await api('calendar/blocks');
  const list = r.data.blocks || [];
  if (!$('#lk-list')) return;
  $('#lk-list').innerHTML = list.length
    ? `<ul class="lock-list">${list.map((b) => `<li><span><strong>${DAYS[new Date(b.date + 'T12:00:00Z').getUTCDay()]}, ${dateIL(b.date)}</strong>${b.reason ? ` – ${esc(b.reason)}` : ''}</span><button class="btn btn-ghost btn-sm" type="button" data-unlk="${b.date}">ביטול הנעילה</button></li>`).join('')}</ul>`
    : 'אין תאריכים נעולים.';
  $('#lk-list').onclick = async (e) => {
    const u = e.target.closest('[data-unlk]');
    if (!u) return;
    const res = await post({ date: u.dataset.unlk, blocked: false });
    if (!res.ok) return toast(res.data.error || 'שגיאה');
    refresh(`הנעילה של ${dateIL(u.dataset.unlk)} בוטלה ✓`);
  };
}

function bookingCard(b) {
  const row = (k, x) => (x || x === 0 ? `<div><dt>${k}</dt><dd>${x}</dd></div>` : '');
  return `<li class="row-item" style="border-inline-start:6px solid ${BK_COLOR[b.status]}">
    <div class="inq">
      <p style="display:flex;justify-content:space-between;gap:8px;margin:10px 0"><strong style="font-size:1.1rem">${esc(b.start || '')}${b.end ? `–${esc(b.end)}` : ''} · ${esc(b.eventTypeName || 'אירוע')}${b.childName ? ` – ${esc(b.childName)}` : ''}</strong>
        <span class="badge" style="background:${BK_COLOR[b.status]};color:var(--ink)">${CAL.data.status[b.status]}</span></p>
      <dl>${row('לקוח', esc(b.name))}${row('טלפון', `<a href="tel:${esc(b.phone)}" dir="ltr">${esc(b.phone)}</a>`)}${row('מייל', esc(b.email))}${row('גיל', esc(b.childAge))}${row('מספר ילדים', b.kids)}${row('מחיר', b.price != null ? `${b.price} ₪` : '')}${row('מקדמה', b.deposit != null ? `${b.deposit} ₪` : '')}</dl>
      ${b.extras?.length ? `<p style="margin:0 0 8px"><strong>תוספות:</strong> ${b.extras.map(esc).join(' · ')}</p>` : ''}
      ${b.notes ? `<p class="msg">${esc(b.notes)}</p>` : ''}
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:0"><button class="btn btn-sm" type="button" data-editbk="${b.id}">עריכה</button>
        ${b.status === 'pending' ? `<button class="btn btn-grass btn-sm" type="button" data-confirm="${b.id}">אישור האירוע</button>` : ''}
        ${b.phone ? `<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/972${esc(b.phone.replace(/\D/g, '').replace(/^0/, ''))}">וואטסאפ</a>` : ''}
        <button class="btn btn-ghost btn-sm" type="button" data-delbk="${b.id}">מחיקה</button></p>
    </div></li>`;
}

function dayPanel(v) {
  const date = CAL.sel;
  const list = CAL.data.bookings.filter((b) => b.date === date);
  const block = CAL.data.blocks.find((b) => b.date === date);
  const st = CAL.data.days[date];
  const dt = new Date(date + 'T12:00:00Z');
  const box = $('#day');
  box.innerHTML = `<section class="panel" style="margin-top:18px">
    <div class="view-head sub"><h2>יום ${DAYS[dt.getUTCDay()]}, ${dateIL(date)}</h2><button class="btn btn-grass btn-sm" type="button" data-new="${date}">+ אירוע בתאריך הזה</button></div>
    <p class="muted" style="margin:0 0 10px">באתר: <strong>${{ open: 'פנוי להזמנות', closed: 'סגור להזמנות (נעול)', full: 'מלא', past: 'לא פתוח להזמנות (עבר / קרוב מדי / רחוק מדי)' }[st] || ''}</strong></p>
    <div class="lock-box ${block ? 'on' : ''}">
      ${block ? `<span>🔒 התאריך נעול להזמנות${block.reason ? ` – ${esc(block.reason)}` : ''}</span><button class="btn btn-ghost btn-sm" type="button" data-unlock>ביטול הנעילה</button>`
        : `<input class="input" id="lock-reason" placeholder="סיבה (רשות, למשל: אירוע פרטי / חג)" style="max-width:320px"><button class="btn btn-ghost btn-sm" type="button" data-lock>🔒 נעילת התאריך להזמנות</button>`}
    </div>
    <div id="bk-form"></div>
    <ul class="rows" style="margin-top:12px">${list.map(bookingCard).join('') || '<li class="muted">אין אירועים בתאריך הזה.</li>'}</ul>
  </section>`;
  box.onclick = async (e) => {
    const t = e.target;
    if (t.closest('[data-lock]') || t.closest('[data-unlock]')) {
      const r = await api('calendar/block', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, blocked: !!t.closest('[data-lock]'), reason: $('#lock-reason')?.value || '' }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      toast(t.closest('[data-lock]') ? 'התאריך ננעל ✓' : 'הנעילה בוטלה ✓');
      await loadCalendar();
      return viewCalendar(v, true);
    }
    const n = t.closest('[data-new]');
    if (n) return openBooking(v, null, n.dataset.new);
    const ed = t.closest('[data-editbk]');
    if (ed) return openBooking(v, CAL.data.bookings.find((b) => b.id === ed.dataset.editbk));
    const c = t.closest('[data-confirm]');
    if (c) {
      const b = CAL.data.bookings.find((x) => x.id === c.dataset.confirm);
      const r = await api(`bookings/${b.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...b, status: 'confirmed' }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      toast('האירוע אושר ✓');
      await loadCalendar();
      return viewCalendar(v, true);
    }
    const d = t.closest('[data-delbk]');
    if (d && confirm('למחוק את האירוע מהיומן? (אפשר גם לשנות סטטוס ל"בוטל")')) {
      const r = await api(`bookings/${d.dataset.delbk}`, { method: 'DELETE' });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      await loadCalendar();
      viewCalendar(v, true);
    }
  };
}

/** New / edit booking form (inside the day panel). */
async function openBooking(v, booking, date) {
  const b = booking ? { ...booking } : { date, start: '16:00', end: '18:30', eventTypeId: S.content.eventTypes[0]?.id || '', status: 'pending', name: '', phone: '', email: '', childName: '', childAge: '', kids: '', extras: [], price: '', deposit: '', notes: '' };
  if (CAL.sel !== b.date || !$('#bk-form')) {
    CAL.month = b.date.slice(0, 7);
    CAL.sel = b.date;
    await viewCalendar(v);
  }
  const box = $('#bk-form');
  const typeOf = () => S.content.eventTypes.find((t) => t.id === b.eventTypeId);
  const extrasHTML = () => {
    const t = typeOf();
    const opts = [...new Set([...(t?.extras || []).map((x) => x.name), ...(b.extras || [])])];
    return opts.length ? opts.map((n) => { const x = t?.extras?.find((e) => e.name === n); return `<label class="check"><input type="checkbox" data-extra="${esc(n)}" ${b.extras?.includes(n) ? 'checked' : ''}><span>${esc(n)}${x ? ` (${x.price} ₪${x.perKid ? ' לילד' : ''})` : ''}</span></label>`; }).join('') : '<span class="muted">לסוג האירוע הזה לא הוגדרו תוספות (ניהול ← אירועים).</span>';
  };
  const suggest = () => {
    const t = typeOf();
    if (!t) return null;
    let sum = Number(t.priceFrom) || 0;
    for (const n of b.extras || []) {
      const x = t.extras?.find((e) => e.name === n);
      if (x) sum += x.perKid ? x.price * (Number(b.kids) || 0) : x.price;
    }
    return sum;
  };
  const F = (k, label, type = 'text', extra = '') => `<label class="f-field"><span>${label}</span><input data-bk="${k}" type="${type}" value="${esc(b[k] ?? '')}" ${extra}></label>`;
  box.innerHTML = `<form class="bk-form" novalidate>
    <h3 style="margin:0 0 10px">${booking ? 'עריכת אירוע' : 'אירוע חדש'}</h3>
    <div class="row-form" style="padding:0">
      ${F('date', 'תאריך', 'date')}${F('start', 'שעת התחלה', 'time')}${F('end', 'שעת סיום', 'time')}
      <label class="f-field"><span>סוג האירוע</span><select data-bk="eventTypeId">${S.content.eventTypes.map((t) => `<option value="${esc(t.id)}" ${t.id === b.eventTypeId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="" ${b.eventTypeId ? '' : 'selected'}>אחר</option></select></label>
      <label class="f-field"><span>סטטוס</span><select data-bk="status">${Object.entries(CAL.data.status).map(([k, l]) => `<option value="${k}" ${k === b.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${F('name', 'שם ההורה / המזמין')}${F('phone', 'טלפון', 'tel', 'dir="ltr"')}${F('email', 'מייל', 'email', 'dir="ltr"')}
      ${F('childName', 'שם החוגג/ת')}${F('childAge', 'גיל')}${F('kids', 'מספר ילדים', 'number', 'min="0"')}
      <div class="f-field wide"><span>תוספות</span><div class="extras" id="bk-extras">${extrasHTML()}</div></div>
      <label class="f-field"><span>מחיר (₪)</span><input data-bk="price" type="number" min="0" value="${b.price ?? ''}"><small class="muted" id="bk-sug"></small></label>
      ${F('deposit', 'מקדמה ששולמה (₪)', 'number', 'min="0"')}
      <label class="f-field wide"><span>הערות (אלרגיות, עוגה, בקשות…)</span><textarea data-bk="notes" rows="3">${esc(b.notes || '')}</textarea></label>
    </div>
    <p class="alert" id="bk-err" role="alert" hidden></p>
    <p style="display:flex;gap:8px"><button class="btn" type="submit">שמירה ביומן</button><button class="btn btn-ghost" type="button" data-cancelbk>ביטול</button></p>
  </form>`;
  const sug = () => { const x = suggest(); $('#bk-sug').innerHTML = x != null ? `מחיר מחושב: ${x} ₪ <button type="button" class="btn btn-ghost btn-sm" data-usesug>להשתמש</button>` : ''; };
  sug();
  const form = $('form', box);
  form.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bk) b[el.dataset.bk] = el.value;
    if (el.dataset.extra !== undefined) b.extras = [...form.querySelectorAll('[data-extra]:checked')].map((x) => x.dataset.extra);
    if (el.dataset.bk === 'eventTypeId') $('#bk-extras').innerHTML = extrasHTML();
    sug();
  });
  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-cancelbk]')) box.innerHTML = '';
    if (e.target.closest('[data-usesug]')) { b.price = suggest(); form.querySelector('[data-bk=price]').value = b.price; }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await api(`bookings${booking ? '/' + booking.id : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    if (!r.ok) {
      const err = $('#bk-err');
      err.hidden = false;
      err.textContent = r.data.error || 'שגיאה';
      return;
    }
    toast('נשמר ביומן ✓');
    CAL.month = r.data.booking.date.slice(0, 7);
    CAL.sel = r.data.booking.date;
    await loadCalendar();
    viewCalendar(v, true);
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  form.querySelector('[data-bk=name]').focus({ preventScroll: true });
}
