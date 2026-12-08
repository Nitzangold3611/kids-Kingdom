// ממלכת הילדים – shared front-end code: data loading, header/footer, hours, WhatsApp, navigation dialog.
import { VERSION } from './version.js';

export const ICONS = {
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.4.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.18 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  nav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 19-9-9 19-2-8z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><path d="M5 21h14"/></svg>',
  cake: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM6 2v2M10 2v2M14 2v2"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.87.24-1.46 1.5-1.46H16.6V4.46A21 21 0 0 0 14.3 4.3c-2.28 0-3.84 1.39-3.84 3.95v2.25H7.9v3h2.56V21z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19.4c-.24 1.06-.87 1.32-1.76.82l-4.86-3.58-2.35 2.26c-.26.26-.48.48-.98.48l.35-4.95 9.02-8.15c.39-.35-.09-.54-.6-.2L6.37 13.1 1.57 11.6c-1.04-.33-1.06-1.04.22-1.54L20.55 2.83c.87-.32 1.63.2 1.35 1.47z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77zm-1.08 16.18h1.7L7.4 4.73H5.58z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.6c.27 0 .53.04.77.12V9.77a5.73 5.73 0 0 0-.77-.05A5.68 5.68 0 1 0 15.54 15.4V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48z"/></svg>',
};

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const fmt = (n) => `${Number(n).toLocaleString('he-IL')} ₪`;

// ---------- data ----------
let contentPromise;
// colour theme (settings.theme): dark = black background (default) · gray · color = colourful · white · light = cream.
// The last choice is cached so the page does not flash.
// Preview versions for the client: /a /b /c /d (→ ?theme=…) keep that theme for the whole visit and show a switcher.
export const THEMES = {
  dark: { label: 'רקע שחור', bar: '#000000' },
  gray: { label: 'רקע אפור', bar: '#e6e7eb' },
  color: { label: 'רקע צבעוני', bar: '#ffd6ec' },
  white: { label: 'רקע לבן', bar: '#ffffff' },
  night: { label: 'לילה בממלכה', bar: '#0a0f30', dark: true },
  purple: { label: 'ממלכה סגולה', bar: '#2a0f45', dark: true },
  sky: { label: 'שמיים ועננים', bar: '#a9dcff' },
  doodle: { label: 'דודלים', bar: '#ffffff' },
  stripes: { label: 'פסים צבעוניים', bar: '#ffe0f0' },
  comic: { label: 'קומיקס', bar: '#fffbe6' },
  neon: { label: 'ניאון', bar: '#000000', dark: true },
  clay: { label: 'בועות תלת־ממד', bar: '#f1ecfb' },
  clean: { label: 'נקי ויוקרתי', bar: '#ffffff' },
  light: { label: 'רקע שמנת', bar: '#d6339a' },
};
THEMES.dark.dark = true;
export const PREVIEW = [['a', 'dark'], ['b', 'gray'], ['c', 'color'], ['d', 'white'], ['e', 'night'], ['f', 'purple'], ['g', 'sky'], ['h', 'doodle'], ['i', 'stripes'], ['j', 'comic'], ['k', 'neon'], ['l', 'clay'], ['m', 'clean']];
function previewTheme() {
  try {
    const q = new URLSearchParams(location.search).get('theme');
    if (q && THEMES[q]) sessionStorage.setItem('kk-theme-preview', q);
    return sessionStorage.getItem('kk-theme-preview');
  } catch { return null; }
}
function applyTheme(theme, cache = true) {
  const t = previewTheme() || (THEMES[theme] ? theme : 'dark');
  const b = document.body;
  if (!b) return;
  for (const k of Object.keys(THEMES)) b.classList.toggle(`theme-${k}`, k === t);
  b.classList.toggle('is-dark', !!THEMES[t].dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[t].bar);
  if (cache && !previewTheme()) try { localStorage.setItem('kk-theme', t); } catch {}
}
try { applyTheme(localStorage.getItem('kk-theme') || 'dark', false); } catch { applyTheme('dark', false); }
/** Version switcher shown only while previewing /a /b /c /d. */
function previewBar() {
  const cur = previewTheme();
  if (!cur) return;
  const bar = document.createElement('nav');
  bar.className = 'theme-preview';
  bar.setAttribute('aria-label', 'גרסאות עיצוב');
  bar.innerHTML = `<span>גרסה:</span>${PREVIEW.map(([k, t]) => `<a href="/${k}" class="${t === cur ? 'on' : ''}" title="${THEMES[t].label}"><b>${k.toUpperCase()}</b> ${THEMES[t].label}</a>`).join('')}
    <button type="button" aria-label="סגירת בורר הגרסאות" title="חזרה לעיצוב הרגיל">✕</button>`;
  bar.querySelector('button').addEventListener('click', () => { try { sessionStorage.removeItem('kk-theme-preview'); } catch {} location.href = location.pathname; });
  document.body.append(bar);
}

export function getContent() {
  contentPromise ||= fetch('/api/content', { headers: { Accept: 'application/json' } }).then((r) => {
    if (!r.ok) throw new Error('content ' + r.status);
    return r.json();
  }).then((c) => { applyTheme(c.settings?.theme); return c; });
  return contentPromise;
}

// ---------- images ----------
export function imgUrl(src, w) {
  if (!src) return '';
  return src.startsWith('/img/') ? `/.netlify/images?url=${encodeURIComponent(src)}&w=${w}&fm=webp&q=75` : src;
}
/** Image, or a colourful placeholder with a crown until a picture is uploaded. */
export function imgTag(src, alt, color = 'magenta', sizes = '(max-width: 600px) 92vw, 400px') {
  if (!src) return `<div class="ph c-${esc(color)}" role="img" aria-label="${esc(alt)}">${ICONS.crown}</div>`;
  const set = [400, 800, 1200].map((w) => `${imgUrl(src, w)} ${w}w`).join(', ');
  return `<img src="${imgUrl(src, 800)}" srcset="${set}" sizes="${sizes}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

/** The admin's simple text format: "## heading", "- bullet", blank line = new paragraph. */
export function richText(text = '') {
  return text.trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split('\n');
    let html = '';
    let list = [];
    let para = [];
    const flush = () => {
      if (list.length) html += `<ul>${list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;
      if (para.length) html += `<p>${esc(para.join(' '))}</p>`;
      list = [];
      para = [];
    };
    for (const l of lines) {
      if (l.startsWith('## ')) { flush(); html += `<h2>${esc(l.slice(3))}</h2>`; }
      else if (l.startsWith('- ')) { if (para.length) flush(); list.push(l.slice(2)); }
      else if (l.trim()) { if (list.length) flush(); para.push(l.trim()); }
    }
    flush();
    return html;
  }).join('');
}

// ---------- opening hours (Israel time) ----------
export const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export function israelNow() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')), time: `${String(Number(get('hour')) % 24).padStart(2, '0')}:${get('minute')}` };
}
export function shifts(h) {
  if (!h || h.closed) return [];
  const s = [];
  if (h.open && h.close) s.push([h.open, h.close]);
  if (h.open2 && h.close2) s.push([h.open2, h.close2]);
  return s;
}
export const shiftsText = (h) => (shifts(h).length ? shifts(h).map(([a, b]) => `${a}–${b}`).join(' · ') : 'סגור');

/** Shifts for a given date: a special date (holiday) wins over the weekly hours. */
function shiftsOn(c, date, day) {
  const sp = (c.specialHours || []).find((s) => s.date === date);
  if (sp) return sp.closed ? [] : [[sp.open, sp.close]];
  return shifts(c.hours.find((h) => h.day === day));
}
export function openStatus(c) {
  const now = israelNow();
  const today = shiftsOn(c, now.date, now.day);
  const cur = today.find(([a, b]) => now.time >= a && now.time < b);
  if (cur) return { open: true, text: `פתוח עכשיו · עד ${cur[1]}` };
  const next = today.find(([a]) => now.time < a);
  if (next) return { open: false, text: `סגור כרגע · נפתח היום ב-${next[0]}` };
  for (let i = 1; i <= 7; i++) {
    const d = new Date(now.date + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + i);
    const s = shiftsOn(c, d.toISOString().slice(0, 10), d.getUTCDay());
    if (s.length) return { open: false, text: `סגור כרגע · נפתח ${i === 1 ? 'מחר' : 'ביום ' + DAYS[d.getUTCDay()]} ב-${s[0][0]}` };
  }
  return { open: false, text: 'סגור כרגע' };
}
export const dateHe = (iso) => new Intl.DateTimeFormat('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));

// ---------- WhatsApp / phone / navigation ----------
export function waNumber(raw = '') {
  let n = String(raw).replace(/\D/g, '');
  if (n.startsWith('9720')) n = '972' + n.slice(4);
  else if (n.startsWith('0')) n = '972' + n.slice(1);
  return n;
}
export const waLink = (s, text) => `https://wa.me/${waNumber(s.whatsapp)}?text=${encodeURIComponent(text || s.whatsappMessage || '')}`;
export const telLink = (phone = '') => `tel:${phone.replace(/[^\d+]/g, '')}`;
export function navLinks(s) {
  const q = encodeURIComponent(s.address || '');
  return { waze: s.wazeUrl || `https://waze.com/ul?q=${q}&navigate=yes`, google: s.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${q}`, apple: `https://maps.apple.com/?q=${q}` };
}

/** Navigation-apps chooser (opened by tapping a map). */
export function openNavDialog(s) {
  $('dialog.nav-dialog')?.remove();
  const l = navLinks(s);
  const q = encodeURIComponent(s.address || '');
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const apps = [
    ['Waze', l.waze, '#33ccff', 'ניווט ברכב'],
    ['Google Maps', l.google, '#34a853', 'ניווט ברכב או בהליכה'],
    ...(apple ? [['Apple Maps', l.apple, '#111', 'המפות של אייפון']] : []),
    ['תחבורה ציבורית', `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=transit`, '#4a63b5', 'מסלול באוטובוס / רכבת (Google)'],
  ];
  const d = document.createElement('dialog');
  d.className = 'nav-dialog';
  d.setAttribute('aria-labelledby', 'nav-title');
  d.innerHTML = `
    <div class="dlg-head"><h2 id="nav-title">איך לנווט?</h2><button class="icon-btn" type="button" data-close aria-label="סגירה">${ICONS.close}</button></div>
    <div class="dlg-body">
      <p class="addr">${ICONS.pin}${esc(s.address)}</p>
      ${s.parkingNote ? `<p class="muted" style="margin:4px 0 0">${esc(s.parkingNote)}</p>` : ''}
      <ul class="nav-apps">${apps.map(([n, href, c, sub]) => `<li><a href="${href}" target="_blank" rel="noopener"><span class="app-dot" style="background:${c}">${ICONS.nav}</span><span><strong>${n}</strong><small>${sub}</small></span></a></li>`).join('')}</ul>
      <button type="button" class="btn btn-ghost" data-copyaddr style="width:100%;margin-top:10px">העתקת הכתובת</button>
    </div>`;
  document.body.append(d);
  $('[data-close]', d).addEventListener('click', () => d.close());
  $('[data-copyaddr]', d).addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(s.address); toast('הכתובת הועתקה'); } catch { toast(s.address); }
  });
  d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.closest('.nav-apps a')) d.close(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}

/** Map of the address; tapping it opens the navigation-apps chooser. */
export function mapBlock(s, height = 220) {
  if (!s.address) return '';
  return `<div class="map-box" style="height:${height}px">
      <iframe src="https://maps.google.com/maps?q=${encodeURIComponent(s.address)}&z=16&hl=iw&output=embed" title="מפה: ${esc(s.address)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" tabindex="-1" aria-hidden="true"></iframe>
      <button type="button" class="map-open" data-nav aria-label="ניווט אל ${esc(s.address)} – בחירת אפליקציית ניווט"><span class="map-cta">${ICONS.nav}ניווט אלינו</span></button>
    </div>`;
}

let toastTimer;
export function toast(msg) {
  let t = $('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- layout ----------
const NAV = [
  ['/', 'בית'],
  ['/events', 'אירועים'],
  ['/promos', 'מבצעים'],
  ['/afterschool', 'צהרון'],
  ['/cafeteria', 'קפיטריה'],
  ['/punch-card', 'כרטיסייה'],
  ['/about', 'אודותינו'],
  ['/contact', 'צור קשר'],
];
const DOT = ['var(--magenta)', 'var(--cherry)', 'var(--tangerine)', 'var(--sun)', 'var(--lime)', 'var(--sky)', 'var(--gold)'];

function header(s) {
  const here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
  return `
  <a class="skip-link" href="#main">דילוג לתוכן</a>
  ${s.announcement ? `<div class="announce" role="note">${esc(s.announcement)}</div>` : ''}
  <header class="site-header"><div class="rainbow"></div>
    <div class="wrap">
      <a class="brand" href="/" aria-label="${esc(s.name)} – לעמוד הבית"><img src="/assets/img/logo.webp" alt="${esc(s.name)}" width="719" height="267"></a>
      <nav class="main-nav" id="main-nav" aria-label="ניווט ראשי">
        ${NAV.map(([href, label]) => `<a href="${href}" ${here === href ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
      <button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false" aria-label="תפריט ניווט">${ICONS.menu}</button>
    </div>
  </header>`;
}

function hoursBlock(c) {
  const st = openStatus(c);
  const now = israelNow();
  const sorted = [...c.hours].sort((a, b) => a.day - b.day);
  return `
    <div class="hours-head"><h2>שעות פעילות</h2><span class="status ${st.open ? 'open' : ''}" role="status">${esc(st.text)}</span></div>
    <table class="hours"><caption class="sr-only">שעות פעילות לפי ימים</caption><tbody>
      ${sorted.map((h) => `<tr class="${h.day === now.day ? 'today' : ''}">
        <th scope="row"><span class="d" style="background:${DOT[h.day]}" aria-hidden="true"></span>יום ${DAYS[h.day]}${h.day === now.day ? '<span class="today-tag">היום</span>' : ''}</th>
        <td class="t">${shifts(h).length ? shifts(h).map(([a, b]) => `<span class="nw">${a}–${b}</span>`).join(' ') : 'סגור'}</td><td class="note">${esc(h.note || '')}</td></tr>`).join('')}
    </tbody></table>
    ${c.specialHours?.length ? `<div class="special"><h3>שעות מיוחדות בקרוב</h3><ul>
      ${c.specialHours.slice(0, 8).map((x) => `<li><span>${dateHe(x.date)}${x.label ? ` · ${esc(x.label)}` : ''}</span><span dir="ltr">${x.closed ? 'סגור' : `${x.open}–${x.close}`}</span></li>`).join('')}
    </ul></div>` : ''}`;
}

function footer(c) {
  const s = c.settings;
  const soc = Object.entries(s.socials || {}).filter(([, u]) => u);
  const names = { instagram: 'אינסטגרם', facebook: 'פייסבוק', tiktok: 'טיקטוק' };
  return `
  <footer class="site-footer">
    <div class="wrap">
      <div>${hoursBlock(c)}</div>
      <div>
        <h2>איך מגיעים</h2>
        <ul class="foot-contact">
          ${s.address ? `<li><span>${ICONS.pin}${esc(s.address)}</span></li>` : ''}
          ${s.phone ? `<li><a href="${telLink(s.phone)}">${ICONS.phone}<span dir="ltr">${esc(s.phone)}</span></a></li>` : ''}
          ${s.email ? `<li><a href="mailto:${esc(s.email)}">${ICONS.mail}${esc(s.email)}</a></li>` : ''}
        </ul>
        ${mapBlock(s, 190)}
        ${soc.length ? `<div style="display:flex;gap:10px;margin-top:16px">${soc.map(([k, u]) => `<a class="icon-btn" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${names[k] || k} (נפתח בחלון חדש)">${ICONS[k] || ''}</a>`).join('')}</div>` : ''}
        <ul class="foot-links">
          ${NAV.slice(1).map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}
          <li><a href="/accessibility">הצהרת נגישות</a></li>
          <li><a href="/terms">תקנון ופרטיות</a></li>
        </ul>
      </div>
    </div>
    <div class="rainbow"></div>
    <div class="legal"><span>© ${new Date().getFullYear()} ${esc(s.name)}</span><span>נבנה על ידי <a href="https://ngqa.net" target="_blank" rel="noopener">NGQA</a></span><span>גרסה <span dir="ltr">${VERSION}</span></span></div>
  </footer>`;
}

const WA_BY_PAGE = { '/events': 'היי, אשמח לפרטים על אירוע / יום הולדת', '/afterschool': 'היי, אשמח לפרטים על הצהרון', '/punch-card': 'היי, אשמח לפרטים על הכרטיסייה' };

/** Playground picture behind the page that moves slower than the content while scrolling (parallax). */
const DEFAULT_BG = '/assets/img/playground-real.webp';
function parallaxBackground(s) {
  if (s.bgEnabled === false || document.body.dataset.noBg !== undefined) return;
  const layer = document.createElement('div');
  layer.className = 'bg-parallax';
  layer.setAttribute('aria-hidden', 'true');
  const src = s.bgImage ? imgUrl(s.bgImage, 1600) : DEFAULT_BG;
  layer.style.setProperty('--bg-img', `url("${src}")`);
  if (s.bgVeil != null && s.bgVeil !== '') layer.style.setProperty('--bg-veil', String(Math.min(0.9, Math.max(0, Number(s.bgVeil) / 100))));
  document.body.prepend(layer);
  document.body.classList.add('has-bg');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // still picture, no movement
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    // the layer is taller than the screen: from the top of the page to the bottom it slides up by the extra height
    layer.style.transform = `translate3d(0, ${-progress * (layer.offsetHeight - innerHeight)}px, 0)`;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}

/** Render header, footer and WhatsApp button around <main>. Returns the site content. */
export async function initLayout() {
  const c = await getContent().catch(() => null);
  const s = c?.settings || { name: 'ממלכת הילדים' };
  const banners = (c?.env === 'dev' ? '<div class="dev-banner">סביבת בדיקות (dev) – לא האתר האמיתי</div>' : '') + (c?.sample ? '<div class="sample-banner">תצוגה עם תוכן לדוגמה – הפרטים יוחלפו בפרטים האמיתיים מהניהול</div>' : '');
  document.body.insertAdjacentHTML('afterbegin', banners + header(s));
  if (c) parallaxBackground(s);
  if (c) promoPopup(c);
  previewBar();
  if (c) {
    const path = location.pathname.replace(/\.html$/, '');
    const wa = s.whatsapp ? `<a class="wa-float" href="${waLink(s, WA_BY_PAGE[path])}" target="_blank" rel="noopener" aria-label="שליחת הודעת וואטסאפ">${ICONS.whatsapp}</a>` : '';
    document.body.insertAdjacentHTML('beforeend', footer(c) + wa);
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('[data-nav]')) return;
      ev.preventDefault();
      openNavDialog(s);
    });
  }
  const btn = $('.menu-toggle');
  const nav = $('#main-nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.innerHTML = open ? ICONS.close : ICONS.menu;
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) btn.click();
  });
  return c;
}

// ---------- promotions ----------
export function promoWhen(p) {
  const parts = [];
  if (p.end) parts.push(`עד ${p.end.split('-').reverse().slice(0, 2).join('/')}`);
  return parts.join(' · ');
}
/** The promotion's button: a link, the WhatsApp chat, or the navigation chooser. */
export function promoCta(p, s, cls = 'btn') {
  if (!p.ctaLink || !p.ctaLabel) return '';
  if (p.ctaLink === 'nav') return `<button type="button" class="${cls}" data-nav>${esc(p.ctaLabel)}</button>`;
  if (p.ctaLink === 'whatsapp') return s.whatsapp ? `<a class="${cls} btn-wa" href="${waLink(s, `היי, ראיתי את המבצע "${p.title}" באתר ואשמח לפרטים`)}" target="_blank" rel="noopener">${ICONS.whatsapp}${esc(p.ctaLabel)}</a>` : '';
  return `<a class="${cls}" href="${esc(p.ctaLink)}">${esc(p.ctaLabel)}</a>`;
}
export const promoUrl = (p) => `${location.origin}/promos/${encodeURIComponent(p.slug || p.id)}`;
/** Share buttons for one promotion: native share sheet (phones), WhatsApp, Facebook, Telegram, X, copy link. */
export function shareBar(p) {
  const url = promoUrl(p);
  const text = `${p.title}${p.priceText ? ` – ${p.priceText}` : ''}`;
  const u = encodeURIComponent(url), t = encodeURIComponent(text);
  const a = (cls, href, icon, label) => `<a class="sh ${cls}" href="${href}" target="_blank" rel="noopener" aria-label="שיתוף ב${label}" title="${label}">${icon}</a>`;
  return `<div class="share" data-share-url="${esc(url)}" data-share-text="${esc(text)}">
    <span class="share-label">שתפו:</span>
    <button type="button" class="sh sh-native" data-share-native hidden aria-label="שיתוף" title="שיתוף">${ICONS.share}</button>
    ${a('sh-wa', `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, ICONS.whatsapp, 'וואטסאפ')}
    ${a('sh-fb', `https://www.facebook.com/sharer/sharer.php?u=${u}`, ICONS.facebook, 'פייסבוק')}
    ${a('sh-tg', `https://t.me/share/url?url=${u}&text=${t}`, ICONS.telegram, 'טלגרם')}
    ${a('sh-x', `https://twitter.com/intent/tweet?url=${u}&text=${t}`, ICONS.x, 'X')}
    <button type="button" class="sh sh-copy" data-share-copy aria-label="העתקת קישור" title="העתקת קישור">${ICONS.link}</button>
  </div>`;
}
/** Wire share buttons inside root (native share appears only where the browser supports it). */
export function bindShare(root = document) {
  if (navigator.share) root.querySelectorAll('[data-share-native]').forEach((b) => { b.hidden = false; });
  if (root.__shareBound) return;
  root.__shareBound = true;
  root.addEventListener('click', async (e) => {
    const box = e.target.closest('.share');
    if (!box) return;
    const { shareUrl: url, shareText: text } = box.dataset;
    if (e.target.closest('[data-share-native]')) { try { await navigator.share({ title: text, text, url }); } catch {} }
    else if (e.target.closest('[data-share-copy]')) {
      const b = e.target.closest('[data-share-copy]');
      try { await navigator.clipboard.writeText(url); b.classList.add('done'); b.title = 'הקישור הועתק'; setTimeout(() => b.classList.remove('done'), 1800); } catch { prompt('העתיקו את הקישור:', url); }
    }
  });
}
export function promoCard(p, s) {
  return `<article class="promo c-${esc(p.color || 'magenta')}" id="promo-${esc(p.slug || p.id)}">
    ${p.image ? `<div class="media">${imgTag(p.image, p.title, p.color, '(max-width: 600px) 92vw, 520px')}</div>` : `<div class="promo-deco" aria-hidden="true">${ICONS.gift}</div>`}
    <div class="body">
      ${promoWhen(p) ? `<span class="kicker">${esc(promoWhen(p))}</span>` : ''}
      <h3>${esc(p.title)}</h3>
      ${p.text ? `<p>${esc(p.text)}</p>` : ''}
      ${p.priceText ? `<span class="promo-price">${esc(p.priceText)}</span>` : ''}
      <div class="promo-cta">${promoCta(p, s)}</div>
      ${shareBar(p)}
    </div></article>`;
}

/** Entry pop-up: the first promotion marked "popup" that is active – once per visit (sessionStorage: shown again in a new tab/visit, not on every page). */
function promoPopup(c) {
  if (/^\/(admin|register|k\/)/.test(location.pathname)) return;
  const p = (c.promotions || []).find((x) => x.popup);
  if (!p) return;
  const key = `kk-promo-${p.id}`;
  try { if (sessionStorage.getItem(key)) return; } catch {}
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    const d = document.createElement('dialog');
    d.className = 'promo-pop';
    d.setAttribute('aria-labelledby', 'pp-title');
    d.innerHTML = `
      <button class="icon-btn pp-close" type="button" data-close aria-label="סגירה">${ICONS.close}</button>
      ${p.image ? `<div class="pp-img">${imgTag(p.image, '', p.color, '440px')}</div>` : `<div class="pp-burst c-${esc(p.color || 'magenta')}" aria-hidden="true">${ICONS.gift}</div>`}
      <div class="pp-body">
        <span class="pp-kicker">🎉 מבצע${promoWhen(p) ? ` · ${esc(promoWhen(p))}` : ''}</span>
        <h2 id="pp-title">${esc(p.title)}</h2>
        ${p.text ? `<p>${esc(p.text)}</p>` : ''}
        ${p.priceText ? `<p class="promo-price">${esc(p.priceText)}</p>` : ''}
        <div class="pp-actions">${promoCta(p, c.settings)}<a class="btn btn-ghost" href="/promos">לכל המבצעים</a></div>
      </div>`;
    document.body.append(d);
    const close = () => d.close();
    d.querySelector('[data-close]').addEventListener('click', close);
    d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.closest('.pp-actions a')) close(); });
    d.addEventListener('close', () => { d.remove(); try { sessionStorage.setItem(key, '1'); } catch {} });
    d.showModal();
  }, 1200);
}

/** Page hero block. */
export const pageHero = (title, intro = '', color = 'magenta', actions = '') =>
  `<section class="page-hero bg-${color}"><div class="confetti" style="position:absolute;inset:0;opacity:.6" aria-hidden="true"></div><div class="wrap"><h1>${esc(title)}</h1>${intro ? `<p>${esc(intro)}</p>` : ''}${actions ? `<div class="actions">${actions}</div>` : ''}</div></section>`;
