// Contact form (contact page, event request, afterschool registration) → POST /api/contact
import { $, esc, LANG } from './common.js';

/**
 * @param {HTMLElement} root
 * @param {{topics:{id,name}[], topicId?:string, lockTopic?:boolean, eventTypes?:object[], childAge?:boolean, page:string, submitLabel?:string}} o
 */
export function renderForm(root, o) {
  const id = (k) => `f-${o.page}-${k}`;
  root.innerHTML = `
  <form class="panel form" novalidate>
    <p class="alert" role="alert" hidden></p>
    <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${o.lockTopic && o.topicId ? `<input type="hidden" name="topicId" value="${esc(o.topicId)}">` : `
    <label class="f-field"><span>נושא הפנייה *</span>
      <select id="${id('topic')}" name="topicId" required><option value="" disabled ${o.topicId ? '' : 'selected'}>בחרו נושא</option>
        ${o.topics.map((t) => `<option value="${esc(t.id)}" ${t.id === o.topicId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`}
    <div class="row">
      <label class="f-field"><span>שם מלא *</span><input name="name" autocomplete="name" required maxlength="80"></label>
      <label class="f-field"><span>טלפון *</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right" required maxlength="20"></label>
    </div>
    <label class="f-field"><span>מייל</span><input name="email" type="email" autocomplete="email" dir="ltr" style="text-align:right" maxlength="120"></label>
    ${o.eventTypes ? `<div class="row">
      <label class="f-field"><span>סוג האירוע</span><select name="eventType"><option value="">לא בטוחים עדיין</option>${o.eventTypes.map((e) => `<option>${esc(e.name)}</option>`).join('')}</select></label>
      <label class="f-field"><span>תאריך מבוקש</span><input name="eventDate" type="date"><span class="date-msg" role="status" aria-live="polite"></span></label>
      <label class="f-field"><span>מספר ילדים משוער</span><input name="kids" type="number" min="1" max="200" inputmode="numeric"></label>
    </div>
    <div class="f-field" id="${id('extras')}" hidden><span>תוספות שמעניינות אותנו</span><div class="extras"></div></div>` : ''}
    ${o.eventTypes || o.childAge ? `<label class="f-field"><span>גיל הילד/ה</span><input name="childAge" maxlength="20"></label>` : ''}
    <label class="f-field"><span>הודעה</span><textarea name="message" rows="4" maxlength="3000"></textarea></label>
    <label class="check"><input type="checkbox" name="consent"><span>קראתי ואני מסכים/ה ל<a href="/privacy">מדיניות הפרטיות</a>. הפרטים ישמשו לחזרה אליי בלבד.</span></label>
    <div><button class="btn" type="submit" style="font-size:1.1rem">${esc(o.submitLabel || 'שליחה')}</button></div>
  </form>`;
  const form = $('form', root);
  if (o.eventTypes) {
    const box = $(`#${id('extras')}`, root);
    const drawExtras = () => {
      const t = o.eventTypes.find((x) => x.name === form.eventType.value);
      const list = t?.extras || [];
      box.hidden = !list.length;
      $('.extras', box).innerHTML = list.map((x) => `<label class="check"><input type="checkbox" name="extras" value="${esc(x.name)}"><span>${esc(x.name)} <small class="muted">${x.price} ₪${x.perKid ? ' לילד' : ''}</small></span></label>`).join('');
    };
    form.eventType.addEventListener('change', drawExtras);
    const msg = $('.date-msg', form);
    form.eventDate.addEventListener('change', async () => {
      const d = form.eventDate.value;
      msg.textContent = '';
      msg.className = 'date-msg';
      form.eventDate.removeAttribute('aria-invalid');
      if (!d) return;
      const r = await fetch(`/api/availability?date=${d}`).then((x) => x.json()).catch(() => null);
      if (!r) return;
      if (r.status === 'open') { msg.textContent = '✓ התאריך פנוי להזמנה'; msg.classList.add('ok'); }
      else { msg.textContent = r.message; msg.classList.add('bad'); form.eventDate.setAttribute('aria-invalid', 'true'); }
    });
    /** called by the availability calendar */
    root.pickDate = (d) => { form.eventDate.value = d; form.eventDate.dispatchEvent(new Event('change')); };
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(form));
    fd.extras = [...form.querySelectorAll('input[name=extras]:checked')].map((x) => x.value);
    fd.consent = form.consent.checked;
    fd.page = o.page;
    fd.lang = LANG;
    form.querySelectorAll('.f-err').forEach((x) => x.remove());
    form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.textContent = 'שולח…';
    const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fd) }).catch(() => null);
    const out = res ? await res.json().catch(() => ({})) : { error: 'אין חיבור לאינטרנט' };
    btn.disabled = false;
    btn.textContent = o.submitLabel || 'שליחה';
    if (res?.ok) {
      root.innerHTML = `<div class="panel success" role="status"><div class="big" aria-hidden="true">🎉</div><h2>תודה! הפנייה התקבלה</h2><p class="muted">נחזור אליכם בהקדם.</p></div>`;
      root.scrollIntoView({ block: 'center' });
      return;
    }
    const alert = $('.alert', form);
    alert.hidden = false;
    alert.textContent = out.error || 'משהו השתבש. אפשר לנסות שוב או לכתוב לנו בוואטסאפ.';
    let first;
    for (const [k, msg] of Object.entries(out.errors || {})) {
      const el = k === 'consent' ? form.consent.closest('label') : form.elements[k];
      if (!el) continue;
      if (k !== 'consent') el.setAttribute('aria-invalid', 'true');
      const p = document.createElement('p');
      p.className = 'f-err';
      p.textContent = msg;
      (k === 'consent' ? el : el.closest('label')).after(p);
      first ||= el;
    }
    (first?.focus ? first : alert).focus?.();
    alert.scrollIntoView({ block: 'center' });
  });
}
