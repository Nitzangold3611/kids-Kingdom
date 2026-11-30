// Punch-card drawing + the staff panel (use entries / load a new card / undo) – card page and register screen.
import { esc, toast } from './common.js';

let qrLoaded;
const loadScript = (src) => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = fail;
  document.head.append(s);
});

/** QR code as an SVG string (dark on white – scanners need the contrast). */
export async function qrSVG(text, size = 230) {
  qrLoaded ||= loadScript('/assets/js/vendor/qrcode.js');
  await qrLoaded;
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const cell = size / (n + 8);
  let path = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${(c + 4) * cell},${(r + 4) * cell}h${cell}v${cell}h-${cell}z`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="קוד QR של הכרטיסייה"><rect width="${size}" height="${size}" fill="#fff" rx="14"/><path d="${path}" fill="#2b2440"/></svg>`;
}

export const dateIL = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

/** Remaining entries + circles of the current card (used ones filled). */
export function entriesHTML(c) {
  const used = Math.max(0, c.total - c.remaining);
  const shown = Math.min(c.total, 30);
  const usedShown = Math.min(used, shown);
  return `<p class="pc-count">${c.remaining}<small> / ${c.total}</small></p>
    <p class="muted" style="margin:0">כניסות שנשארו</p>
    <div class="pc-grid" role="img" aria-label="נוצלו ${used} כניסות מתוך ${c.total}">
      ${Array.from({ length: shown }, (_, i) => `<span class="pc-dot ${i < usedShown ? 'on' : ''}">${i < usedShown ? '✓' : i + 1}</span>`).join('')}
    </div>
    ${c.expires ? `<p class="pc-exp ${c.expired ? 'bad' : ''}">${c.expired ? 'פג תוקף ב-' : 'בתוקף עד '}${dateIL(c.expires)}</p>` : ''}`;
}

const when = (iso) => new Date(iso).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
export const historyHTML = (list) =>
  list?.length
    ? `<ul class="pc-hist">${list.map((h) => `<li><span>${h.type === 'use' ? `כניסה${h.n > 1 ? ` של ${h.n} ילדים` : ''}` : `➕ נטענו ${h.n} כניסות${h.typeName ? ` (${esc(h.typeName)})` : ''}`}</span><time>${when(h.at)}</time></li>`).join('')}</ul>`
    : '<p class="muted">עוד אין כניסות.</p>';

/** Staff panel inside `root` for a card (from the register API). onChange(newData) after each action. */
export function staffPanel(root, card, types, onChange) {
  root.innerHTML = `<section class="panel" aria-label="פעולות קופה">
    <h2 style="font-size:1.3rem">🧾 קופה – ${esc(card.name)} <small class="muted">#${esc(card.short)}</small></h2>
    <p class="muted" style="margin-top:0">טלפון: <span dir="ltr">${esc(card.phone)}</span> · נשארו ${card.remaining} · ${card.expires ? `תוקף ${dateIL(card.expires)}` : ''}</p>
    ${card.expired ? '<p class="alert">תוקף הכרטיסייה פג – אפשר לטעון כרטיסייה חדשה</p>' : ''}
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      ${[1, 2, 3].map((n) => `<button class="btn btn-grass" style="font-size:1.15rem;padding:14px 22px" type="button" data-use="${n}" ${card.expired || card.remaining < n ? 'disabled' : ''}>${n === 1 ? 'כניסה אחת' : `${n} ילדים`}</button>`).join('')}
    </div>
    <details style="margin-top:14px"><summary><strong>➕ טעינת כרטיסייה (אחרי תשלום)</strong></summary>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">
        ${types.map((t) => `<button class="btn btn-sky btn-sm" type="button" data-load="${esc(t.id)}">${esc(t.name)} · ${t.price} ₪</button>`).join('')}
      </div></details>
    ${card.canUndo ? '<button class="btn btn-ghost btn-sm" style="margin-top:14px" type="button" data-undo>↩ ביטול הפעולה האחרונה</button>' : ''}
  </section>`;
  const call = async (path, body) => {
    const res = await fetch(`/api/admin/register/card/${card.token}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    return { ok: res.ok, out: await res.json().catch(() => ({})) };
  };
  root.onclick = async (e) => {
    const b = e.target.closest('[data-use], [data-load], [data-undo]');
    if (!b || b.disabled) return;
    if (b.dataset.load) {
      const t = types.find((x) => x.id === b.dataset.load);
      if (!confirm(`לטעון ${t.name} (${t.entries} כניסות) לכרטיסייה של ${card.name}? רק אחרי תשלום.`)) return;
    }
    b.disabled = true;
    const r = b.dataset.use ? await call('use', { n: Number(b.dataset.use) }) : b.dataset.load ? await call('load', { typeId: b.dataset.load }) : await call('undo');
    b.disabled = false;
    if (!r.ok) return toast(r.out.error || 'שגיאה');
    toast(b.dataset.use ? `נוקב ✓ נשארו ${r.out.card.remaining}` : b.dataset.load ? 'הכרטיסייה נטענה ✓' : 'הפעולה בוטלה');
    navigator.vibrate?.(60);
    onChange(r.out.card);
  };
}
