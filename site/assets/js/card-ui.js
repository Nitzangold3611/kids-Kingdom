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

const BALLOON_COLORS = ['#e8399f', '#f03e3e', '#ff8a2a', '#f7cf2f', '#7cc04a', '#22b8cf', '#4a63b5', '#9b5de5', '#ff7ac0', '#22a35a'];

/** One balloon. used = popped (faded, with a tick). */
export function balloonSVG(color, used, i) {
  const sway = (i % 2 ? 1 : -1) * 6;
  if (used)
    return `<svg viewBox="0 0 40 64" aria-hidden="true"><path d="M20 40 q${sway / 2} 10 0 22" stroke="#c9c0d3" stroke-width="1.5" fill="none"/>
      <path d="M8 22 l4 -6 l3 5 l5 -8 l4 8 l5 -6 l3 7" stroke="${color}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>
      <circle cx="20" cy="27" r="9" fill="#fff" stroke="${color}" stroke-width="2" opacity=".9"/><path d="m15.5 27 3 3 6-6" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<svg viewBox="0 0 40 64" aria-hidden="true"><path d="M20 41 q${sway} 9 0 22" stroke="#9b90ad" stroke-width="1.5" fill="none"/>
    <ellipse cx="20" cy="20" rx="15" ry="18" fill="${color}"/><path d="M17 37.5 h6 l-3 4 z" fill="${color}"/>
    <ellipse cx="14" cy="12" rx="3.5" ry="6" fill="#fff" opacity=".45" transform="rotate(-20 14 12)"/></svg>`;
}

/** One wrapped candy. used = empty, opened wrapper (faded, with a tick). */
export function candySVG(color, used, i) {
  const id = `cg${i}`;
  if (used)
    return `<svg viewBox="0 0 72 44" aria-hidden="true">
      <path d="M6 10 L20 18 L20 26 L6 34 L10 22 Z" fill="${color}" opacity=".22"/><path d="M66 10 L52 18 L52 26 L66 34 L62 22 Z" fill="${color}" opacity=".22"/>
      <path d="M20 18 Q36 6 52 18 L52 26 Q36 38 20 26 Z" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" opacity=".55"/>
      <circle cx="36" cy="22" r="9" fill="#fff" stroke="${color}" stroke-width="2"/><path d="m31.5 22 3 3 6-6" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<svg viewBox="0 0 72 44" aria-hidden="true"><defs><clipPath id="${id}"><ellipse cx="36" cy="22" rx="17" ry="14"/></clipPath></defs>
    <path d="M20 22 L4 8 Q2 22 4 36 Z" fill="${color}"/><path d="M52 22 L68 8 Q70 22 68 36 Z" fill="${color}"/>
    <path d="M20 22 L8 14 M20 22 L7 22 M20 22 L8 30 M52 22 L64 14 M52 22 L65 22 M52 22 L64 30" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>
    <ellipse cx="36" cy="22" rx="17" ry="14" fill="${color}"/>
    <g clip-path="url(#${id})" stroke="#fff" stroke-width="4" stroke-opacity=".7" fill="none"><path d="M18 34 L40 4"/><path d="M28 40 L50 10"/><path d="M38 44 L60 14"/></g>
    <ellipse cx="29" cy="15" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-25 29 15)"/>
    <circle cx="20" cy="22" r="2.2" fill="${color}" stroke="#fff" stroke-opacity=".6"/><circle cx="52" cy="22" r="2.2" fill="${color}" stroke="#fff" stroke-opacity=".6"/></svg>`;
}

const STYLES = {
  candy: { draw: candySVG, free: '🍬 כניסה פנויה', used: '✔ סוכריה שנאכלה = כניסה שנוצלה' },
  balloon: { draw: balloonSVG, free: '🎈 כניסה פנויה', used: '✔ בלון שהתפוצץ = כניסה שנוצלה' },
};

/** Remaining entries as candies / balloons + count + expiry. style: 'candy' (default) | 'balloon' */
export function entriesHTML(c, style = 'candy') {
  const S = STYLES[style] || STYLES.candy;
  const used = Math.max(0, c.total - c.remaining);
  const shown = Math.min(c.total, 30);
  const usedShown = Math.min(used, shown);
  return `<div class="pc-sun" role="img" aria-label="נשארו ${c.remaining} כניסות מתוך ${c.total}">
      <span class="num">${c.remaining}</span><span class="of">מתוך ${c.total}</span><span class="lbl">${c.remaining === 1 ? 'כניסה נשארה' : 'כניסות נשארו'}</span></div>
    <div class="pc-balloons pc-${style === 'balloon' ? 'balloon' : 'candy'}" aria-hidden="true">
      ${Array.from({ length: shown }, (_, i) => `<span class="pc-b ${i < usedShown ? 'used' : ''}" style="--d:${(i % 5) * 0.15}s">${S.draw(BALLOON_COLORS[i % BALLOON_COLORS.length], i < usedShown, i)}</span>`).join('')}
    </div>
    ${c.total > 30 ? `<p class="muted" style="margin:0">ועוד ${c.total - 30} כניסות</p>` : ''}
    <p class="pc-legend"><span>${S.free}</span><span>${S.used}</span></p>
    ${c.expires ? `<p class="pc-exp ${c.expired ? 'bad' : ''}">${c.expired ? '⏰ פג תוקף ב-' : '⏳ בתוקף עד '}${dateIL(c.expires)}</p>` : ''}`;
}

const hhmm = (iso) => new Date(iso).toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' });
const when = (iso) => new Date(iso).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
export const historyHTML = (list) =>
  list?.length
    ? `<ul class="pc-hist">${list.map((h) => `<li><span>${h.type === 'use' ? `🎉 כניסה${h.n > 1 ? ` של ${h.n} ילדים` : ''}` : `🎁 נטענו ${h.n} כניסות${h.typeName ? ` (${esc(h.typeName)})` : ''}`}</span><time>${when(h.at)}</time></li>`).join('')}</ul>`
    : '<p class="muted">עוד אין כניסות.</p>';

/** Staff panel inside `root` for a card (from the register API). onChange(card, renewed) after each action.
 *  Cards are one-time: a finished card (all entries used / expired) can only be renewed = a new card. */
export function staffPanel(root, card, types, onChange) {
  const head = `<h2 style="font-size:1.3rem">🧾 קופה – ${esc(card.name)} <small class="muted">#${esc(card.short)}</small></h2>
    <p class="muted" style="margin-top:0">טלפון: <span dir="ltr">${esc(card.phone)}</span> · נשארו ${card.remaining} מתוך ${card.total} · ${card.expires ? `תוקף ${dateIL(card.expires)}` : ''}</p>`;
  let body;
  if (card.renewedTo) {
    body = `<p class="alert warn">הכרטיסייה הזו נגמרה וכבר חודשה – ללקוח יש כרטיסייה חדשה.</p>
      <button class="btn btn-sky" type="button" data-goto="${esc(card.renewedTo)}">לכרטיסייה החדשה ←</button>`;
  } else if (card.finished) {
    body = `<div class="pc-over"><strong>🏁 ${card.expired && card.remaining > 0 ? 'תוקף הכרטיסייה פג' : 'כל הכניסות בכרטיסייה נוצלו'}</strong><span>הכרטיסייה לא בתוקף יותר. אחרי תשלום – פותחים כרטיסייה חדשה ללקוח (קישור ומספר חדשים):</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">
        ${types.map((t) => `<button class="btn btn-sky" type="button" data-renew="${esc(t.id)}">🔄 חידוש: ${esc(t.name)} · ${t.price} ₪</button>`).join('')}
      </div>`;
  } else {
    body = `<div style="display:flex;flex-wrap:wrap;gap:10px">
      ${[1, 2, 3].map((n) => `<button class="btn btn-grass" style="font-size:1.15rem;padding:14px 22px" type="button" data-use="${n}" ${card.remaining < n ? 'disabled' : ''}>${n === 1 ? 'כניסה אחת' : `${n} ילדים`}</button>`).join('')}
    </div>
    ${card.remaining <= 2 ? `<p class="muted" style="margin:10px 0 0">⚠️ נשארו ${card.remaining} – כשהכרטיסייה נגמרת היא לא בתוקף, ומחדשים בכרטיסייה חדשה.</p>` : ''}`;
  }
  root.innerHTML = `<section class="panel" aria-label="פעולות קופה">${head}${body}
    ${card.todayUses?.length && !card.renewedTo ? `<div class="pc-cancel"><h3>ניקובים היום</h3><ul>${card.todayUses.map((u) => `<li><span>🎉 ${u.n === 1 ? 'כניסה אחת' : `${u.n} ילדים`} · ${hhmm(u.at)}</span><button class="btn btn-ghost btn-sm" type="button" data-cancel="${esc(u.at)}" data-n="${u.n}">↩ ביטול ניקוב</button></li>`).join('')}</ul></div>` : ''}
    ${card.canUndo && !card.renewedTo ? '<button class="btn btn-ghost btn-sm" style="margin-top:14px" type="button" data-undo>↩ ביטול הטעינה האחרונה</button>' : ''}
  </section>`;
  const call = async (path, body) => {
    const res = await fetch(`/api/admin/register/card/${card.token}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    return { ok: res.ok, out: await res.json().catch(() => ({})) };
  };
  root.onclick = async (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) {
      const res = await fetch(`/api/admin/register/find?token=${g.dataset.goto}`, { cache: 'no-store' });
      const out = await res.json().catch(() => ({}));
      return res.ok ? onChange(out.card) : toast(out.error || 'שגיאה');
    }
    const b = e.target.closest('[data-use], [data-renew], [data-undo], [data-cancel]');
    if (!b || b.disabled) return;
    if (b.dataset.cancel) {
      if (!confirm(`לבטל את הניקוב (${b.dataset.n === '1' ? 'כניסה אחת' : `${b.dataset.n} ילדים`}, ${hhmm(b.dataset.cancel)})? הכניסות יחזרו לכרטיסייה.`)) return;
      b.disabled = true;
      const r = await call('cancel', { at: b.dataset.cancel });
      b.disabled = false;
      if (!r.ok) return toast(r.out.error || 'שגיאה');
      toast(`הניקוב בוטל ✓ נשארו ${r.out.card.remaining}`);
      return onChange(r.out.card);
    }
    if (b.dataset.renew) {
      const t = types.find((x) => x.id === b.dataset.renew);
      if (!confirm(`לפתוח ל${card.name} כרטיסייה חדשה – ${t.name} (${t.entries} כניסות)? רק אחרי תשלום.`)) return;
    }
    b.disabled = true;
    const r = b.dataset.use ? await call('use', { n: Number(b.dataset.use) }) : b.dataset.renew ? await call('renew', { typeId: b.dataset.renew }) : await call('undo');
    b.disabled = false;
    if (!r.ok) {
      toast(r.out.error || 'שגיאה');
      if (r.out.card) onChange(r.out.card); // e.g. already renewed → show the new card
      return;
    }
    const left = r.out.card.remaining;
    toast(b.dataset.use ? (left ? `נוקב ✓ נשארו ${left}` : 'נוקב ✓ זו הייתה הכניסה האחרונה – הכרטיסייה נגמרה') : b.dataset.renew ? 'נפתחה כרטיסייה חדשה ✓ שלחו ללקוח את הקישור החדש' : 'הפעולה בוטלה');
    navigator.vibrate?.(60);
    onChange(r.out.card, !!b.dataset.renew);
  };
}
