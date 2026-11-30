// ממלכת הילדים – admin (single-page app, same model as Parco): loads the whole content document,
// edits it locally and saves it as one version. Inquiries and punch cards are saved immediately.
import { esc, DAYS, toast, imgUrl } from '/assets/js/common.js';
import { VERSION } from '/assets/js/version.js';
import { dateIL, entriesHTML } from '/assets/js/card-ui.js';

const app = document.getElementById('app');
const S = { content: null, base: 0, dirty: false, view: 'inquiries', edit: null, env: 'production', saving: false, inquiries: null, cards: null };

const VIEWS = [
  ['inquiries', 'פניות', '📥'],
  ['topics', 'נושאי פנייה', '🏷️'],
  ['events', 'אירועים', '🎂'],
  ['menu', 'תפריט קפיטריה', '☕'],
  ['pages', 'צהרון ואודות', '📄'],
  ['hours', 'שעות פעילות', '🕘'],
  ['cards', 'כרטיסיות', '🎟️'],
  ['settings', 'פרטי העסק וניווט', '⚙️'],
];
const COLORS = [['magenta', 'מג׳נטה'], ['sky', 'כחול'], ['grass', 'ירוק'], ['cherry', 'אדום'], ['sun', 'צהוב'], ['tangerine', 'כתום']];
const INQ_STATUS = { new: ['חדשה', 'var(--magenta)'], in_progress: ['בטיפול', 'var(--sun)'], closed: ['נסגרה', '#ccc'] };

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
    fields: [['name', 'שם האירוע', 'text'], ['short', 'תיאור קצר', 'textarea'], ['includes', 'מה כלול (שורה לכל פריט)', 'lines'], ['duration', 'משך', 'text'], ['kids', 'מספר ילדים', 'text'], ['priceFrom', 'מחיר החל מ- (₪, ריק = בהתאמה אישית)', 'num'], ['color', 'צבע הכרטיס', 'color'], ['image', 'תמונה (4:3)', 'image'], ['active', 'מוצג באתר', 'bool']],
    blank: () => ({ id: uid('e'), name: '', short: '', includes: [], duration: '', kids: '', priceFrom: null, image: '', color: 'magenta', active: true }),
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
    renderLogin('פג תוקף ההתחברות. התחברו שוב.');
    throw new Error('unauthorized');
  }
  return { ok: res.ok, status: res.status, data };
}

// ---------- login ----------
function renderLogin(msg = '') {
  app.innerHTML = `<main class="login"><form id="login-form" class="panel">
      <img src="/assets/img/logo.webp" alt="ממלכת הילדים" width="719" height="267">
      <h1>כניסה למערכת הניהול</h1>
      <label class="f-field"><span>סיסמה</span><input type="password" name="password" autocomplete="current-password" required autofocus></label>
      <p class="alert" role="alert" ${msg ? '' : 'hidden'}>${esc(msg)}</p>
      <button class="btn" type="submit">כניסה</button>
      <a href="/" class="muted center">חזרה לאתר</a></form></main>`;
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await api('login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: e.target.password.value }) });
    if (!r.ok) return renderLogin(r.data.error || 'שגיאה');
    start();
  });
}

// ---------- shell ----------
async function start() {
  const me = await api('me').catch(() => null);
  if (!me?.ok) return renderLogin();
  if (me.data.role !== 'admin') return renderLogin('הסיסמה הזו פותחת רק את מסך הקופה (/register)');
  S.env = me.data.env;
  const r = await api('content');
  S.content = r.data;
  S.base = r.data.version;
  for (const l of Object.values(LISTS)) getPath(l.path)?.sort(byOrder);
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
        <p class="adm-ver">גרסה <span dir="ltr">${VERSION}</span> · תוכן v${S.base}</p>
      </aside>
      <main class="adm-main" id="view"></main>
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
  const r = await api('content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: S.content, baseVersion: S.base }) });
  S.saving = false;
  btn.disabled = false;
  btn.textContent = 'שמירה ופרסום באתר';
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
  const v = $('#view');
  location.hash = S.view;
  const views = { inquiries: viewInquiries, topics: () => listEditor('topics'), events: () => listEditor('events'), menu: viewMenu, pages: viewPages, hours: viewHours, cards: viewCards, settings: viewSettings };
  (views[S.view] || viewInquiries)(v);
}

// ---------- generic list editor ----------
function fieldHTML(key, [name, label, type], x) {
  const id = `f-${key}-${name}`;
  const v = x[name];
  const wrap = (inner) => `<label class="f-field ${['textarea', 'lines', 'image'].includes(type) ? 'wide' : ''}"><span>${esc(label)}</span>${inner}</label>`;
  switch (type) {
    case 'bool': return `<label class="check wide"><input type="checkbox" data-f="${name}" data-t="bool" ${v ? 'checked' : ''}><span>${esc(label)}</span></label>`;
    case 'textarea': return wrap(`<textarea id="${id}" data-f="${name}" rows="3">${esc(v || '')}</textarea>`);
    case 'lines': return wrap(`<textarea id="${id}" data-f="${name}" data-t="lines" rows="5">${esc((v || []).join('\n'))}</textarea>`);
    case 'tags': return wrap(`<input id="${id}" data-f="${name}" data-t="tags" value="${esc((v || []).join(', '))}">`);
    case 'num': case 'int': return wrap(`<input id="${id}" data-f="${name}" data-t="${type}" type="number" inputmode="decimal" min="0" step="${type === 'int' ? 1 : 'any'}" value="${v ?? ''}">`);
    case 'email': return wrap(`<input id="${id}" data-f="${name}" dir="ltr" value="${esc(v || '')}">`);
    case 'date': case 'time': return wrap(`<input id="${id}" data-f="${name}" type="${type}" value="${esc(v || '')}">`);
    case 'color': return wrap(`<select id="${id}" data-f="${name}">${COLORS.map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
    case 'category': return wrap(`<select id="${id}" data-f="${name}">${S.content.menu.categories.map((c) => `<option value="${esc(c.id)}" ${v === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`);
    case 'image': return `<div class="f-field wide"><span>${esc(label)}</span>${imageField(name, v)}</div>`;
    default: return wrap(`<input id="${id}" data-f="${name}" value="${esc(v ?? '')}">`);
  }
}
function imageField(name, v) {
  return `<div class="img-field" data-img="${name}">
    ${v ? `<img src="${imgUrl(v, 200)}" alt="" onerror="this.src='${esc(v)}'">` : '<div class="img-empty">אין תמונה</div>'}
    <div><label class="btn btn-sky btn-sm">${v ? 'החלפת תמונה' : 'העלאת תמונה'}<input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" data-upload="${name}"></label>
    ${v ? `<button class="btn btn-ghost btn-sm" type="button" data-noimg="${name}">הסרה</button>` : ''}</div></div>`;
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
  box.addEventListener('input', (e) => {
    const el = e.target.closest('[data-f]');
    if (!el) return;
    const t = el.dataset.t;
    let v = el.value;
    if (t === 'bool') v = el.checked;
    else if (t === 'num') v = el.value === '' ? null : Number(el.value);
    else if (t === 'int') v = el.value === '' ? null : Math.round(Number(el.value));
    else if (t === 'lines') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (t === 'tags') v = el.value.split(',').map((s) => s.trim()).filter(Boolean);
    x[el.dataset.f] = v;
    markDirty();
    onChange();
  });
  box.addEventListener('change', async (e) => {
    const up = e.target.closest('[data-upload]');
    if (!up?.files[0]) return;
    const url = await upload(up.files[0]);
    if (!url) return;
    x[up.dataset.upload] = url;
    markDirty();
    up.closest('.img-field').outerHTML = imageField(up.dataset.upload, url);
  });
  box.addEventListener('click', (e) => {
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
      ${S.edit === x.id ? `<div class="row-form">${L.fields.map((f) => fieldHTML(key, f, x)).join('')}</div>` : ''}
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
  const open = root.querySelector('.row-item.editing');
  if (open) {
    const x = list.find((y) => y.id === open.dataset.id);
    bindFields(open.querySelector('.row-form'), x, () => {
      const head = open.querySelector('.row-title');
      head.querySelector('strong').textContent = L.label(x) || '(בלי שם)';
      head.querySelector('small').textContent = L.sub(x).filter(Boolean).join(' · ');
    });
  }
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
      <div class="faq-list">${(p.faq || []).map((f, i) => `<div class="faq-row" data-i="${i}"><input data-q placeholder="שאלה" value="${esc(f.q)}" aria-label="שאלה"><input data-a placeholder="תשובה" value="${esc(f.a)}" aria-label="תשובה"><button type="button" class="icon danger" data-delfaq="${i}" aria-label="מחיקת שאלה">🗑</button></div>`).join('')}</div>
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
      f.q = row.querySelector('[data-q]').value;
      f.a = row.querySelector('[data-a]').value;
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
    <p class="muted">משמרת שנייה (למשל בוקר ואחה״צ) – אופציונלית. השעות מוצגות בתחתית כל עמוד, עם ״פתוח עכשיו״.</p>
    <div class="panel" style="overflow-x:auto"><table class="hours-edit"><thead><tr><th>יום</th><th>סגור</th><th>פתיחה</th><th>סגירה</th><th>פתיחה 2</th><th>סגירה 2</th><th>הערה</th></tr></thead><tbody>
      ${hours.map((h) => `<tr data-day="${h.day}"><th>${DAYS[h.day]}</th>
        <td><input type="checkbox" data-k="closed" ${h.closed ? 'checked' : ''} aria-label="${DAYS[h.day]} סגור"></td>
        ${['open', 'close', 'open2', 'close2'].map((k) => `<td><input type="time" data-k="${k}" value="${esc(h[k] || '')}" ${h.closed ? 'disabled' : ''} aria-label="${DAYS[h.day]} ${k}"></td>`).join('')}
        <td><input data-k="note" value="${esc(h.note || '')}" aria-label="${DAYS[h.day]} הערה"></td></tr>`).join('')}
    </tbody></table></div>
    <div id="special" style="margin-top:28px"></div>`;
  v.querySelector('.hours-edit').addEventListener('input', (e) => {
    const tr = e.target.closest('tr[data-day]');
    const h = S.content.hours.find((x) => x.day === Number(tr.dataset.day));
    const k = e.target.dataset.k;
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
        <label class="f-field wide"><span>הערת חניה</span><input data-f="parkingNote" value="${esc(s.parkingNote || '')}"></label>
      </div>
      <iframe id="map-prev" title="תצוגה מקדימה של המפה" style="width:100%;height:220px;border:0;border-radius:16px;margin-top:12px" loading="lazy" src="https://maps.google.com/maps?q=${encodeURIComponent(s.address || '')}&z=16&hl=iw&output=embed"></iframe>
    </section>
    <section class="panel"><h2>כללי</h2><div class="row-form">
      ${F('name', 'שם העסק')}${F('tagline', 'משפט פתיחה בדף הבית')}
      <label class="f-field wide"><span>מחיר כניסה / הערה בדף הבית</span><input data-f="entryNote" value="${esc(s.entryNote || '')}"></label>
      <label class="f-field wide"><span>הודעה בראש האתר (ריק = מוסתרת)</span><input data-f="announcement" value="${esc(s.announcement || '')}" placeholder="למשל: סגורים מחר לרגל אירוע פרטי"></label>
    </div></section>
    <section class="panel"><h2>רקע האתר</h2>
      <p class="muted">תמונה מאחורי התוכן, שזזה לאט כשגוללים. בלי תמונה – מוצג איור המשחקייה. מומלץ תמונה לאורך (למשל 1200×2000).</p>
      <div class="row-form">
        <label class="check wide"><input type="checkbox" data-f="bgEnabled" data-t="bool" ${s.bgEnabled !== false ? 'checked' : ''}><span>להציג תמונת רקע</span></label>
        <div class="f-field wide"><span>תמונת רקע</span>${imageField('bgImage', s.bgImage)}
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-bgpreset="">איור המשחקייה</button><button type="button" class="btn btn-ghost btn-sm" data-bgpreset="/assets/img/playground-photo.webp">תמונה לדוגמה (מגלשות)</button></div></div>
        <label class="f-field"><span>שכבת הבהרה מעל התמונה (0–90%, יותר = טקסט קריא יותר)</span><input type="number" min="0" max="90" step="5" data-f="bgVeil" data-t="int" value="${s.bgVeil ?? 60}"></label>
      </div></section>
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
      viewSettings.t = setTimeout(() => { $('#map-prev').src = `https://maps.google.com/maps?q=${encodeURIComponent(s.address)}&z=16&hl=iw&output=embed`; }, 800);
    }
  });
  v.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bgpreset]');
    if (!b) return;
    s.bgImage = b.dataset.bgpreset;
    if (b.dataset.bgpreset && (s.bgVeil ?? 60) < 75) s.bgVeil = 75; // the photo is dark – more veil keeps text readable
    markDirty();
    viewSettings(v);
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
  const list = S.inquiries.filter((i) => (!f.topic || i.topic === f.topic) && (!f.status || i.status === f.status));
  const when = (iso) => new Date(iso).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  v.innerHTML = `<div class="view-head"><h1>פניות</h1>
      <div class="filters">
        <select id="f-topic" aria-label="סינון לפי נושא"><option value="">כל הנושאים</option>${topics.map((t) => `<option ${t === f.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <select id="f-status" aria-label="סינון לפי סטטוס"><option value="">כל הסטטוסים</option>${Object.entries(INQ_STATUS).map(([k, [l]]) => `<option value="${k}" ${k === f.status ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn btn-ghost btn-sm" type="button" id="csv">ייצוא לאקסל</button>
        <button class="btn btn-ghost btn-sm" type="button" id="reload">רענון</button>
      </div></div>
    <ul class="rows">${list.map((i) => `<li class="row-item ${S.edit === i.id ? 'editing' : ''}" data-id="${i.id}">
      <div class="row-head"><span class="badge" style="background:${INQ_STATUS[i.status][1]}">${INQ_STATUS[i.status][0]}</span>
        <button type="button" class="row-title" data-open="${i.id}" aria-expanded="${S.edit === i.id}"><strong>${esc(i.name)} · ${esc(i.topic)}</strong><small>${when(i.createdAt)} · ${esc(i.message || i.eventType || '')}</small></button></div>
      ${S.edit === i.id ? `<div class="inq">
        <dl>${[['טלפון', i.phone], ['מייל', i.email], ['סוג אירוע', i.eventType], ['תאריך מבוקש', i.eventDate && dateIL(i.eventDate)], ['מספר ילדים', i.kids], ['גיל', i.childAge]].filter(([, x]) => x).map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
        ${i.message ? `<p class="msg">${esc(i.message)}</p>` : ''}
        <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-grass btn-sm" href="tel:${esc(i.phone)}">📞 חיוג</a>
          <a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="https://wa.me/972${esc(i.phone.replace(/\D/g, '').replace(/^0/, ''))}?text=${encodeURIComponent(`היי ${i.name}, כאן ממלכת הילדים לגבי הפנייה שלך`)}">וואטסאפ</a>
          ${i.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(i.email)}">מייל</a>` : ''}</p>
        <div class="row-form"><label class="f-field"><span>סטטוס</span><select data-st>${Object.entries(INQ_STATUS).map(([k, [l]]) => `<option value="${k}" ${k === i.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="f-field"><span>הערה פנימית</span><input data-note value="${esc(i.note || '')}"></label></div>
        <p style="display:flex;gap:8px"><button class="btn btn-sm" type="button" data-upd="${i.id}">עדכון</button><button class="btn btn-ghost btn-sm" type="button" data-delinq="${i.id}">מחיקה</button></p>
      </div>` : ''}</li>`).join('')}</ul>
    ${list.length ? '' : '<p class="muted">אין פניות להצגה.</p>'}`;
  $('#f-topic').onchange = (e) => { f.topic = e.target.value; viewInquiries(v); };
  $('#f-status').onchange = (e) => { f.status = e.target.value; viewInquiries(v); };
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
  v.querySelector('.rows').onclick = async (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { S.edit = S.edit === o.dataset.open ? null : o.dataset.open; return viewInquiries(v); }
    const u = e.target.closest('[data-upd]');
    if (u) {
      const box = u.closest('.inq');
      const r = await api(`inquiries/${u.dataset.upd}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: $('[data-st]', box).value, note: $('[data-note]', box).value }) });
      if (!r.ok) return toast(r.data.error || 'שגיאה');
      Object.assign(S.inquiries.find((x) => x.id === u.dataset.upd), r.data.inquiry);
      toast('עודכן ✓');
      return viewInquiries(v);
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
      <div class="row-head"><span class="badge" style="background:${c.expired ? '#ccc' : c.remaining ? 'var(--grass)' : 'var(--sun)'}">${c.remaining}/${c.total}</span>
        <button type="button" class="row-title" data-card="${c.token}"><strong>${esc(c.name)} · <span dir="ltr">${esc(c.phone)}</span></strong><small>#${esc(c.short)} · ${c.expires ? `תוקף ${dateIL(c.expires)}` : ''}${c.expired ? ' (פג)' : ''}${c.lastVisit ? ` · ביקור אחרון ${new Date(c.lastVisit).toLocaleDateString('he-IL')}` : ''}</small></button></div>
      ${S.edit === c.token ? `<div class="inq" style="text-align:center">${entriesHTML(c)}
        <div class="row-form" style="text-align:start"><label class="f-field"><span>תיקון ידני – כניסות שנשארו</span><input type="number" min="0" data-rem value="${c.remaining}"></label>
          <label class="f-field"><span>תוקף</span><input type="date" data-exp value="${esc(c.expires || '')}"></label>
          <label class="f-field wide"><span>הערה לתיקון</span><input data-adjnote></label></div>
        <p style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn btn-sm" type="button" data-adj="${c.token}">שמירת תיקון</button>
          <a class="btn btn-ghost btn-sm" href="/k/${c.token}" target="_blank">פתיחת הכרטיסייה</a>
          <button class="btn btn-ghost btn-sm" type="button" data-delcard="${c.token}">מחיקה (בקשת פרטיות)</button></p></div>` : ''}</li>`).join('')}</ul>` : '<p class="muted">אין כרטיסיות.</p>';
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

start();
