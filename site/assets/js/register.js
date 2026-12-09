// Register screen (/register) – for the playground's phone/tablet: scan a customer's card, use entries,
// load a new card after payment, find a card by phone / number, open a card for a new customer.
import { installApp, standalone, registerSW } from './install.js';
import { $, esc, toast, getContent } from './common.js';
import { staffPanel, entriesHTML } from './card-ui.js';

registerSW();
document.addEventListener('click', (e) => { if (e.target.closest('[data-scannext]')) scan(); });
const root = $('#reg');
let types = [];
let cardStyle = 'candy';
getContent().then((c) => { cardStyle = c.settings?.cardStyle || 'candy'; }).catch(() => {});
const api = async (path, opts = {}) => {
  const res = await fetch(`/api/admin/${path}`, { cache: 'no-store', ...opts, headers: { 'Content-Type': 'application/json' } });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
};

function login(msg = '') {
  root.innerHTML = `<form class="panel" id="login" style="max-width:420px;margin:40px auto;text-align:center">
      <img src="/assets/img/logo.webp" alt="" width="719" height="267" style="width:220px;height:auto;margin:0 auto 10px">
      <h1 style="font-size:1.6rem">קופה – כרטיסיות</h1><p class="muted">כניסה עם סיסמת הקופה</p>
      <label class="f-field"><span class="sr-only">סיסמה</span><input type="password" id="pw" autocomplete="current-password" required></label>
      <p class="alert" role="alert" ${msg ? '' : 'hidden'} style="margin-top:10px">${esc(msg)}</p>
      <button class="btn" style="width:100%;margin-top:12px" type="submit">כניסה</button></form>`;
  $('#login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await api('login', { method: 'POST', body: JSON.stringify({ password: $('#pw').value, screen: 'register' }) });
    if (!r.ok) return login(r.data.error || 'סיסמה שגויה');
    home();
  });
}

async function home() {
  types = (await api('register/types')).data.types || [];
  root.innerHTML = `
    <header style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px">
      <img src="/assets/img/logo.webp" alt="ממלכת הילדים" width="719" height="267" style="height:46px;width:auto">
      <h1 style="font-size:1.4rem;margin:0">קופה</h1>
      <span style="display:flex;gap:6px"><button class="btn btn-ghost btn-sm" type="button" id="reg-install" ${standalone() ? 'hidden' : ''}>📲 לאייקון</button><button class="btn btn-ghost btn-sm" type="button" id="logout">יציאה</button></span></header>
    <button class="btn scan-big" type="button" id="scan"><span aria-hidden="true">📷</span> סריקת כרטיסייה</button>
    <p class="muted center" style="font-size:.88rem;margin:8px 0 0">טיפ: אפשר לסרוק גם עם המצלמה הרגילה של הטלפון – הכרטיסייה תיפתח עם כפתורי הניקוב.</p>
    <form class="panel" id="find" style="margin-top:14px;display:flex;gap:10px;align-items:end;flex-wrap:wrap">
      <label class="f-field" style="flex:1;min-width:200px"><span>חיפוש לפי שם, טלפון או מספר כרטיסייה</span>
        <input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="נועה / 050… / 4827"></label>
      <button class="btn btn-sky" type="submit">חיפוש</button>
    </form>
    <div id="scanner" hidden></div>
    <div id="result" style="margin-top:14px"></div>
    <details class="panel" id="new-box" style="margin-top:14px"><summary><strong>+ לקוח חדש – פתיחת כרטיסייה (אחרי תשלום)</strong></summary>
      <form id="new" class="form" novalidate style="margin-top:12px">
        <div class="row">
          <label class="f-field"><span>שם ההורה</span><input id="n-name" autocomplete="off" maxlength="60" required placeholder="שם פרטי ומשפחה"></label>
          <label class="f-field"><span>טלפון נייד</span><input id="n-phone" type="tel" inputmode="tel" maxlength="20" autocomplete="off" dir="ltr" style="text-align:right" required placeholder="05X-XXXXXXX"></label>
        </div>
        <label class="f-field"><span>סוג כרטיסייה</span><select id="n-type">${types.map((t) => `<option value="${esc(t.id)}">${esc(t.name)} – ${t.price} ₪</option>`).join('')}</select></label>
        <p class="alert" id="n-err" role="alert" hidden></p>
        <div><button class="btn btn-grass" type="submit">פתיחת כרטיסייה</button></div>
      </form></details>`;
  $('#logout').onclick = async () => {
    await api('logout', { method: 'POST' });
    login();
  };
  $('#scan').onclick = scan;
  $('#reg-install').onclick = () => installApp({ title: 'הקופה על מסך הבית', icon: '/assets/img/register-icon-192.png', text: 'אייקון של הקופה בטלפון של המשחקייה – נפתח ישר למצלמה לסריקת כרטיסיות.', what: 'והקופה על המסך 🎉' });
  if (new URLSearchParams(location.search).get('scan') === '1' && !sessionStorage.getItem('kk-autoscan')) { sessionStorage.setItem('kk-autoscan', '1'); scan(); }
  $('#find').onsubmit = async (e) => {
    e.preventDefault();
    const raw = $('#q').value.trim();
    if (raw.length < 2) return showResult(null, 'כתבו לפחות 2 תווים – שם, טלפון או מספר כרטיסייה');
    let q = raw.replace(/\D/g, '');
    if (q.startsWith('972')) q = '0' + q.slice(3).replace(/^0/, '');
    // a full phone number or an exact card number → straight to the card
    if (/^\d+$/.test(raw.replace(/[\s+-]/g, '')) && (q.length >= 9 || q.length === 4)) {
      const r = await api(`register/find?${q.length >= 9 ? 'phone' : 'short'}=${q}`);
      if (r.ok) return showResult(r.data.card);
    }
    searchList(raw);
  };
  $('#new').onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#n-err');
    const r = await api('register/new', { method: 'POST', body: JSON.stringify({ name: $('#n-name').value, phone: $('#n-phone').value, typeId: $('#n-type').value }) });
    if (!r.ok) {
      if (r.data.card) {
        // the customer already has an active card: no new card was opened – say so clearly, above the existing card
        err.hidden = true;
        $('#new-box').open = false;
        navigator.vibrate?.([80, 60, 80]);
        return showResult(r.data.card, null, false, r.data.error);
      }
      err.hidden = false;
      err.textContent = r.data.error || 'שגיאה';
      return;
    }
    err.hidden = true;
    $('#new-box').open = false;
    e.target.reset();
    toast(r.data.renewed ? 'הכרטיסייה הקודמת נגמרה – נפתחה כרטיסייה חדשה ✓' : 'הכרטיסייה נפתחה ✓');
    showResult(r.data.card, null, true);
  };
}

// ---------- search results list (name / part of a name / part of a phone) ----------
async function searchList(q) {
  const box = $('#result');
  box.innerHTML = '<p class="muted">מחפש…</p>';
  const r = await api(`register/search?q=${encodeURIComponent(q)}`);
  if (!r.ok) return showResult(null, r.data.error);
  const list = r.data.cards || [];
  if (!list.length) {
    box.innerHTML = `<p class="alert">לא נמצאה כרטיסייה עבור "${esc(q)}". אפשר לפתוח כרטיסייה חדשה למטה.</p>`;
    return;
  }
  box.innerHTML = `<section class="panel"><h2 style="font-size:1.2rem;margin-bottom:8px">נמצאו ${list.length} כרטיסיות</h2>
    <table class="res-table"><thead><tr><th>שם מלא</th><th>נייד</th><th>מס׳ כרטיסייה</th><th>נשארו</th><th></th></tr></thead><tbody>
    ${list.sort((a, b) => (a.finished === b.finished ? 0 : a.finished ? 1 : -1)).map((c) => `<tr class="${c.finished ? 'exp' : ''}">
      <td data-l="שם מלא"><strong>${esc(c.name)}</strong></td>
      <td data-l="נייד" class="tel"><span dir="ltr">${esc(c.phone.replace(/^(\d{3})(\d+)$/, '$1-$2'))}</span></td>
      <td data-l="מס׳ כרטיסייה" class="num">#${esc(c.short)}</td>
      <td data-l="נשארו">${c.finished ? `<small class="bad">${c.renewed ? 'נוצלה · חודשה' : c.expired && c.remaining ? 'פג תוקף' : 'נוצלה'}</small>` : `${c.remaining}/${c.total}`}</td>
      <td class="act"><button class="btn btn-sm" type="button" data-open="${esc(c.token)}">כניסה לכרטיסייה ←</button></td></tr>`).join('')}
    </tbody></table></section>`;
  box.onclick = async (e) => {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    b.disabled = true;
    const f = await api(`register/find?token=${b.dataset.open}`);
    box.onclick = null;
    f.ok ? showResult(f.data.card) : showResult(null, f.data.error);
  };
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showResult(card, error, justOpened = false, warning = '') {
  const box = $('#result');
  box.onclick = null;
  if (!card) {
    box.innerHTML = `<p class="alert">${esc(error || 'לא נמצאה כרטיסייה')}</p>`;
    return;
  }
  const link = `${location.origin}/k/${card.token}`;
  const msg = `היי ${card.name}, זו הכרטיסייה הדיגיטלית שלך בממלכת הילדים 👑\n${link}\nשמרו את הקישור – ומציגים את הקוד בכל כניסה.`;
  const wa = `https://wa.me/972${card.phone.replace(/^0/, '')}?text=${encodeURIComponent(msg)}`;
  box.innerHTML = `${warning ? `<div class="alert warn dup-warn" role="alert"><strong>⚠️ לא נפתחה כרטיסייה חדשה</strong><br>${esc(warning)}<br>זו הכרטיסייה הקיימת של הלקוח:</div>` : ''}${justOpened ? `<p class="ok-box">✓ נפתחה כרטיסייה חדשה #${esc(card.short)} – שלחו ללקוח את הקישור החדש בוואטסאפ</p>` : ''}<section class="panel ${card.finished ? 'pc-done-panel' : ''}" style="text-align:center">${entriesHTML(card, cardStyle)}
      <p style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:0">
        <a class="btn ${justOpened ? 'btn-wa' : 'btn-ghost'} btn-sm" href="${wa}" target="_blank" rel="noopener">שליחת הקישור ללקוח בוואטסאפ</a>
        <a class="btn btn-ghost btn-sm" href="/k/${card.token}" target="_blank" rel="noopener">פתיחת הכרטיסייה</a></p></section>
    <div id="staff" style="margin-top:14px"></div>
    <button class="btn scan-big scan-next" type="button" data-scannext><span aria-hidden="true">📷</span> סריקת הלקוח הבא</button>`;
  staffPanel($('#staff'), card, types, (fresh, renewed) => showResult(fresh, null, renewed));
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- camera scanner: full screen, BarcodeDetector where available, jsQR otherwise ----------
let stream;
async function scan() {
  document.querySelector('.scan-full')?.remove();
  const box = document.createElement('div');
  box.className = 'scan-full';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'סריקת כרטיסייה');
  box.innerHTML = `<video playsinline muted autoplay></video>
    <div class="scan-frame" aria-hidden="true"><span class="scan-line"></span></div>
    <p class="scan-hint">מכוונים את המצלמה לקוד שבטלפון של הלקוח</p>
    <div class="scan-bar"><button type="button" class="scan-btn" id="cam-torch" hidden aria-label="פנס">🔦</button><button type="button" class="scan-btn scan-close" id="cam-close">✕ סגירה</button></div>`;
  document.body.append(box);
  document.body.style.overflow = 'hidden';
  let done = false;
  const stop = () => {
    done = true;
    stream?.getTracks().forEach((t) => t.stop());
    box.remove();
    document.body.style.overflow = '';
  };
  box.querySelector('#cam-close').onclick = stop;
  addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { stop(); removeEventListener('keydown', esc); } });
  const video = box.querySelector('video');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  } catch {
    stop();
    return toast('אין גישה למצלמה – אשרו גישה למצלמה בדפדפן, או חפשו לפי מספר / שם');
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  // torch (Android Chrome)
  const track = stream.getVideoTracks()[0];
  if (track?.getCapabilities?.().torch) {
    let on = false;
    const tb = box.querySelector('#cam-torch');
    tb.hidden = false;
    tb.onclick = () => { on = !on; track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); tb.classList.toggle('on', on); };
  }
  let detect;
  if ('BarcodeDetector' in window) {
    const bd = new window.BarcodeDetector({ formats: ['qr_code'] });
    detect = async () => (await bd.detect(video))[0]?.rawValue;
  } else {
    await new Promise((ok, fail) => {
      if (window.jsQR) return ok();
      const s = document.createElement('script');
      s.src = '/assets/js/vendor/jsQR.js';
      s.onload = ok;
      s.onerror = fail;
      document.head.append(s);
    });
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    detect = async () => {
      if (!video.videoWidth) return null;
      const scale = Math.min(1, 720 / video.videoWidth);
      cv.width = video.videoWidth * scale;
      cv.height = video.videoHeight * scale;
      ctx.drawImage(video, 0, 0, cv.width, cv.height);
      return window.jsQR(ctx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })?.data;
    };
  }
  const tick = async () => {
    if (done) return;
    const text = await detect().catch(() => null);
    // the card QR is a link …/k/<token>; a typed / printed 4-digit card number also works
    const m = text && text.match(/\/k\/([a-zA-Z0-9]{16})/);
    if (m) {
      box.classList.add('hit');
      navigator.vibrate?.(80);
      setTimeout(stop, 180);
      const r = await api(`register/find?token=${m[1]}`);
      return r.ok ? showResult(r.data.card) : showResult(null, r.data.error);
    }
    setTimeout(tick, 150);
  };
  tick();
}

const me = await api('me');
if (me.ok && ['register', 'admin'].includes(me.data.role)) home();
else login();
