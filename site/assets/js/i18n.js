// Site languages: Hebrew (default, /), English (/en/…) and Russian (/ru/…).
// The pages and scripts are written in Hebrew; in English/Russian every Hebrew text on the page is swapped for its
// translation from /assets/i18n/<lang>.json – fixed texts and the admin content alike. Translations typed in the
// admin (fields like title_en / title_ru) win over the file. New text added in the admin without a translation
// shows in Hebrew until it is translated.
const m = location.pathname.match(/^\/(en|ru)(\/|$)/);
export const LANG = m ? m[1] : 'he';
export const LANGS = [['he', 'עב', 'עברית'], ['en', 'EN', 'English'], ['ru', 'RU', 'Русский']];
export const LOCALE = { he: 'he-IL', en: 'en-GB', ru: 'ru-RU' }[LANG];
export const DIR = LANG === 'he' ? 'rtl' : 'ltr';
const HEB = /[֐-׿]/;

let dict = {};
let patterns = [];
if (LANG !== 'he') {
  try {
    const d = await (await fetch(`/assets/i18n/${LANG}.json`, { cache: 'no-cache' })).json();
    dict = d.strings || {};
    patterns = (d.patterns || []).map(([re, to]) => [new RegExp(re), to]);
  } catch { /* stays Hebrew */ }
  document.documentElement.lang = LANG;
  document.documentElement.dir = DIR;
}

/** Path in the current language: /events → /en/events. */
export const url = (path) => (LANG === 'he' || !path.startsWith('/') ? path : `/${LANG}${path === '/' ? '' : path}`);
/** The same page in another language. */
export function pathIn(lang) {
  const bare = location.pathname.replace(/^\/(en|ru)(?=\/|$)/, '') || '/';
  return (lang === 'he' ? bare : `/${lang}${bare === '/' ? '' : bare}`) + location.search + location.hash;
}

const misses = new Set();
const setText = (n) => { const v = n.nodeValue; if (HEB.test(v)) { const x = t(v); if (x !== v) n.nodeValue = x; } };
/** Translate one Hebrew string (exact match, then patterns). */
export function t(he) {
  if (LANG === 'he' || he == null) return he;
  const s = String(he);
  if (!HEB.test(s)) return s;
  const k = s.trim();
  if (dict[k] != null) return s.replace(k, dict[k]);
  for (const [re, to] of patterns) if (re.test(k)) return s.replace(k, k.replace(re, (...g) => to.replace(/\$(\d)/g, (_, i) => t(g[i] ?? ''))));
  misses.add(k);
  return s;
}
window.__i18nMisses = misses;

/** Content from the admin: an own translation (field_en) wins, then the shared dictionary. */
export function tc(obj, key) {
  if (!obj) return '';
  if (LANG !== 'he' && obj[`${key}_${LANG}`]) return obj[`${key}_${LANG}`];
  return t(obj[key]);
}
/** Add the admin's own translations (…_en / …_ru) to the dictionary, so the page swap picks them up. */
const MD = /^(#{1,6}\s+|[-*]\s+)/;
export function learnContent(c) {
  if (LANG === 'he' || !c) return;
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const mm = k.match(/^(.*)_(en|ru)$/);
      if (mm && mm[2] === LANG && typeof v === 'string' && v.trim() && typeof o[mm[1]] === 'string') {
        dict[o[mm[1]].trim()] = v.trim();
        // multi-line texts are also shown line by line / paragraph by paragraph ("## " headings and "- " lists too)
        const a = o[mm[1]].split(/\n+/).map((x) => x.trim()).filter(Boolean);
        const b = v.split(/\n+/).map((x) => x.trim()).filter(Boolean);
        if (a.length === b.length) a.forEach((x, i) => { dict[x] = b[i]; dict[x.replace(MD, '').trim()] = b[i].replace(MD, '').trim(); });
      } else if (mm && mm[2] === LANG && Array.isArray(v) && Array.isArray(o[mm[1]])) {
        o[mm[1]].forEach((x, i) => { if (typeof x === 'string' && x.trim() && v[i]) dict[x.trim()] = String(v[i]).trim(); });
      } else if (typeof v === 'object') walk(v);
    }
  };
  walk(c);
}

// ---------- swap the Hebrew on the page ----------
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'content'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE']);
const LOCAL = /^\/(?!(en|ru)(\/|$)|k\/|api\/|img\/|assets\/|admin|register|\.netlify)/;

function fixEl(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (v && HEB.test(v) && !(a === 'content' && el.tagName !== 'META')) { const n = t(v); if (n !== v) el.setAttribute(a, n); }
  }
  if (el.tagName === 'INPUT' && /^(button|submit)$/.test(el.type) && HEB.test(el.value)) { const n = t(el.value); if (n !== el.value) el.value = n; }
  if (el.tagName === 'A') {
    const h = el.getAttribute('href');
    if (h && LOCAL.test(h) && !el.dataset.lang) { const n = url(h); if (n !== h) el.setAttribute('href', n); }
  }
}
function swap(root) {
  if (LANG === 'he' || !root) return;
  if (root.nodeType === 3) return setText(root);
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1) { if (SKIP.has(root.tagName)) return; fixEl(root); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && SKIP.has(n.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) setText(n); else fixEl(n);
  }
}
export function translatePage() {
  if (LANG === 'he') return;
  if (HEB.test(document.title)) document.title = t(document.title);
  swap(document.body);
  new MutationObserver((list) => {
    for (const r of list) {
      if (r.type === 'characterData') setText(r.target); else if (r.type === 'attributes') fixEl(r.target);
      else r.addedNodes.forEach(swap);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat('href') });
  // native dialogs used by a few pages
  const conf = window.confirm.bind(window);
  window.confirm = (msg) => conf(t(msg));
}

/** Language links for the header. */
export const langSwitch = () => `<nav class="lang-switch" aria-label="Language / שפה">${LANGS.map(([k, short, full]) => `<a href="${pathIn(k)}" data-lang="${k}" hreflang="${k}" lang="${k}" ${k === LANG ? 'aria-current="true"' : ''} title="${full}">${short}</a>`).join('')}</nav>`;
