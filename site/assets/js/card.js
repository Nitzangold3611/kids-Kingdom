// Customer punch card: /k/<secret>. Shows the card and its QR. If the register (or admin) is logged in on
// this phone, the staff panel appears under the card – scanning the QR with the phone camera lands here.
import { initLayout, $, esc } from './common.js';
import { qrSVG, entriesHTML, historyHTML, staffPanel } from './card-ui.js';
import { saveCardBox, registerSW } from './install.js';

registerSW();

const site = await initLayout();
const cardStyle = site?.settings?.cardStyle || 'candy';
const root = $('#card');
const token = location.pathname.split('/').filter(Boolean).pop();
const link = `${location.origin}/k/${token}`;
let staff = false;
let types = [];
let timer;

async function load() {
  const res = await fetch(`/api/card/${encodeURIComponent(token)}`, { cache: 'no-store' }).catch(() => null);
  if (!res) {
    // no internet and no saved copy yet
    if (!root.querySelector('.pc-ticket')) root.innerHTML = '<div class="panel" style="text-align:center"><h1>אין חיבור לאינטרנט</h1><p>נסו שוב בעוד רגע. אחרי שהכרטיסייה נפתחה פעם אחת היא תעבוד גם בלי אינטרנט.</p></div>';
    clearTimeout(timer);
    timer = setTimeout(load, 15000);
    return;
  }
  if (!res.ok) {
    root.innerHTML = '<div class="panel" style="text-align:center"><h1>הכרטיסייה לא נמצאה</h1><p>בדקו שהקישור מלא, או בקשו אותו שוב בקופה.</p></div>';
    return;
  }
  const c = await res.json();
  if (!root.querySelector('.pc-ticket')) {
    root.innerHTML = `<section class="pc-ticket" aria-labelledby="pc-title">
        <div class="pc-top confetti">
          <img src="/assets/img/logo.webp" alt="ממלכת הילדים" width="719" height="267" class="pc-logo">
          <h1 id="pc-title">הכרטיסייה של <span class="m">${esc(c.name)}</span></h1>
          <div id="pc-entries"></div>
        </div>
        <div class="pc-perf" aria-hidden="true"></div>
        <div class="pc-stub">
          <div class="pc-qr" id="pc-qr"></div>
          <div><p class="pc-scan">📷 מציגים בכניסה לסריקה</p><p class="pc-short" dir="ltr">#${esc(c.short)}</p><p class="muted" style="margin:0;font-size:.85rem">אפשר גם לומר בקופה את מספר הכרטיסייה</p></div>
        </div>
      </section>
      <div id="pc-save"></div>
      <div id="pc-staff" style="margin-top:18px"></div>
      <section class="panel" style="margin-top:18px"><h2 style="font-size:1.3rem">🎉 ההיסטוריה שלי</h2><div id="pc-hist"></div>
        <p class="muted" style="font-size:.9rem">שמרו את הקישור לעמוד הזה (או הוסיפו אותו למסך הבית) כדי להגיע לכרטיסייה מהר. <a href="/terms">תקנון</a></p></section>`;
    $('#pc-qr').innerHTML = await qrSVG(link, 170);
    if (!staff) saveCardBox($('#pc-save'), { link, name: c.name });
  }
  $('#pc-entries').innerHTML = entriesHTML(c, cardStyle);
  $('#pc-hist').innerHTML = historyHTML(c.history);
  if (staff) await loadStaff();
  clearTimeout(timer);
  timer = setTimeout(load, staff ? 60000 : 15000);
}

async function loadStaff() {
  const r = await fetch(`/api/admin/register/find?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
  if (r.ok) staffPanel($('#pc-staff'), (await r.json()).card, types, () => load());
}

try {
  const me = await fetch('/api/admin/me', { cache: 'no-store' });
  staff = me.ok && ['register', 'admin'].includes((await me.json()).role);
  if (staff) types = (await (await fetch('/api/admin/register/types', { cache: 'no-store' })).json()).types || [];
} catch {}
load();
