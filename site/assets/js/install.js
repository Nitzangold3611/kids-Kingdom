// "Save the card on the phone": Android/Chrome → the browser's own install window (the card gets its own icon);
// iPhone → 3 short steps (Safari has no install button). Plus a no-fuss fallback: send the link to yourself in
// WhatsApp / copy it. The service worker (/sw.js) also keeps the saved card working without internet.
import { ICONS, esc, toast } from './common.js';

export const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inApp = () => /FBAN|FBAV|Instagram|Line\/|; wv\)|WhatsApp/i.test(navigator.userAgent); // in-app browsers can't add to the home screen

let deferred = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
addEventListener('appinstalled', () => { deferred = null; document.querySelectorAll('[data-save-card]').forEach((b) => b.closest('.save-card')?.classList.add('saved')); });

export function registerSW() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
}

const SHARE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

function steps({ link, waText, title = 'שמירת הכרטיסייה בטלפון', icon = '/assets/img/card-icon-192.png', text = 'אייקון של הכרטיסייה על מסך הבית – פותחים בלחיצה ומציגים בכניסה. עובד גם בלי אינטרנט.', what = 'והכרטיסייה על המסך 🎉' }) {
  document.querySelector('dialog.save-dialog')?.remove();
  const ios = isIOS();
  const list = inApp()
    ? ['קודם פותחים את הכרטיסייה בדפדפן: לוחצים על <strong>⋮</strong> או על <strong>שיתוף</strong> ובוחרים <strong>"פתיחה בדפדפן" / "פתיחה ב-Safari"</strong>', 'שם לוחצים שוב על <strong>"שמירת הכרטיסייה בטלפון"</strong>']
    : ios
      ? [`לוחצים על כפתור השיתוף ${SHARE} בתחתית המסך (בספארי)`, 'גוללים ובוחרים <strong>"הוספה למסך הבית"</strong>', `לוחצים <strong>"הוספה"</strong> – ${what}`]
      : ['פותחים את תפריט הדפדפן <strong>⋮</strong> (למעלה)', 'בוחרים <strong>"הוספה למסך הבית"</strong> או <strong>"התקנת אפליקציה"</strong>', `מאשרים – ${what}`];
  const d = document.createElement('dialog');
  d.className = 'nav-dialog save-dialog';
  d.setAttribute('aria-labelledby', 'save-title');
  d.innerHTML = `<div class="dlg-head"><h2 id="save-title">${esc(title)}</h2><button class="icon-btn" type="button" data-close aria-label="סגירה">${ICONS.close}</button></div>
    <div class="dlg-body">
      <div class="save-hero"><img src="${icon}" alt="" width="64" height="64"><p>${esc(text)}</p></div>
      <ol class="save-steps">${list.map((s) => `<li>${s}</li>`).join('')}</ol>
      ${link ? `<p class="muted" style="margin:14px 0 8px;font-weight:600">או בדרך הכי פשוטה:</p>
      <div class="save-alt">
        <a class="btn btn-wa" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">${ICONS.whatsapp}שליחה לעצמי בוואטסאפ</a>
        <button class="btn btn-ghost" type="button" data-copy>העתקת הקישור</button>
      </div>` : ''}
    </div>`;
  document.body.append(d);
  d.querySelector('[data-close]').onclick = () => d.close();
  d.addEventListener('click', (e) => e.target === d && d.close());
  d.addEventListener('close', () => d.remove());
  if (link) d.querySelector('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('הקישור הועתק ✓'); } catch { prompt('העתיקו את הקישור:', link); } };
  d.showModal();
}

/** The "save on the phone" box under the card. */
export function saveCardBox(box, { link, name }) {
  const waText = `הכרטיסייה שלי בממלכת הילדים 🎟️\n${link}`;
  if (standalone()) { box.innerHTML = '<p class="save-card saved">✓ הכרטיסייה שמורה בטלפון – פותחים מהאייקון שעל מסך הבית</p>'; return; }
  box.innerHTML = `<div class="save-card">
    <button class="btn save-btn" type="button" data-save-card><img src="/assets/img/card-icon-192.png" alt="" width="40" height="40"><span><strong>שמירת הכרטיסייה בטלפון</strong><small>אייקון על מסך הבית · פתיחה בלחיצה</small></span></button>
    <a class="save-wa" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener">${ICONS.whatsapp}או שליחת הקישור לעצמי בוואטסאפ</a></div>`;
  box.querySelector('[data-save-card]').onclick = async () => {
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice.catch(() => ({}));
      deferred = null;
      if (outcome === 'accepted') { box.querySelector('.save-card').classList.add('saved'); toast('נשמר ✓ הכרטיסייה על מסך הבית'); }
      return;
    }
    steps({ link, waText });
  };
}

/** Install the current page as an app (the register): the browser's window, or the steps. */
export async function installApp(o) {
  if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => ({})); deferred = null; return; }
  steps(o);
}
