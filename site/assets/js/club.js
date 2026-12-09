import { initLayout, $, esc, pageHero, LANG, url } from './common.js';

const c = await initLayout();
const club = c?.club || {};
$('#hero').outerHTML = pageHero(club.title || 'מועדון הלקוחות', 'מצטרפים בחינם – ומקבלים את כל ההטבות ישר למייל 🎈', 'magenta');
const perks = String(club.perks || '').split('\n').map((x) => x.trim()).filter(Boolean);
$('#club-info').innerHTML = `<h2 style="font-size:1.5rem">למה להצטרף?</h2>
  ${club.text ? `<p>${esc(club.text)}</p>` : ''}
  ${perks.length ? `<ul class="perks">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
  <p class="muted" style="font-size:.9rem;margin-bottom:0">אפשר להסיר את עצמכם מהדיוור בכל רגע – בקישור שבתחתית כל מייל.</p>`;
if (c?.settings?.name) $('#consent-text').textContent = `אני רוצה לקבל מבצעים והטבות מ${c.settings.name} במייל ומאשר/ת שמלאו לי 18. אפשר להסיר את עצמי בכל עת.`;

const form = $('#club-form');
const alertBox = $('.alert', form);
const src = new URLSearchParams(location.search).get('src') || '';
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertBox.hidden = true;
  const btn = $('button[type=submit]', form);
  btn.disabled = true;
  const body = Object.fromEntries(new FormData(form));
  body.consent = form.consent.checked;
  body.src = src;
  body.lang = LANG;
  try {
    const r = await fetch('/api/club', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'משהו השתבש – נסו שוב');
    form.innerHTML = `<div class="center" style="padding:20px 0"><div style="font-size:3rem">🎉</div>
      <h2>${d.existed ? 'אתם כבר במועדון!' : 'ברוכים הבאים למועדון!'}</h2>
      <p>${d.existed ? 'הפרטים עודכנו. נמשיך לשלוח לכם את ההטבות למייל.' : 'שלחנו לכם מייל ברוכים הבאים (שווה להציץ גם בתיקיית הקידומי מכירות / ספאם).'}</p>
      <a class="btn" href="${url('/promos')}">למבצעים שלנו</a></div>`;
  } catch (err) {
    alertBox.textContent = err.message;
    alertBox.hidden = false;
    btn.disabled = false;
  }
});
