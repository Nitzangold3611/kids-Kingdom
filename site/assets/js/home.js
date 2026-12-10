import { initLayout, $, esc, ICONS, waLink, mapBlock, promoCard, bindShare, afterschoolOn } from './common.js';

const c = await initLayout();
const s = c?.settings || {};
const SERVICES = [
  ['/events', 'ימי הולדת ואירועים', 'חגיגה מלכותית עם מנחה, כתר והפתעות', 'cake', 'magenta'],
  ['/afterschool', 'צהרון', 'ארוחה חמה, שיעורים ומשחק עד אחה״צ', 'users', 'sky'],
  ['/cafeteria', 'קפיטריה', 'קפה טוב להורים ופינוקים לילדים', 'coffee', 'tangerine'],
  ['/punch-card', 'כרטיסייה דיגיטלית', 'כל הכניסות שלכם בטלפון', 'ticket', 'grass'],
];
$('#tagline').textContent = s.tagline || '';
$('#entry').textContent = s.entryNote || '';
$('#hero-actions').innerHTML = (s.whatsapp ? `<a class="btn btn-wa" href="${waLink(s)}" target="_blank" rel="noopener">${ICONS.whatsapp}דברו איתנו בוואטסאפ</a>` : '') + (s.address ? `<a class="btn btn-sky" href="#where">${ICONS.pin}איך מגיעים?</a>` : '');
$('#services').innerHTML = SERVICES.filter(([h]) => h !== '/afterschool' || afterschoolOn(c)).map(([href, t, d, ic, col]) => `<a class="service bg-${col}" href="${href}"><span class="ic">${ICONS[ic]}</span><h3>${t}</h3><p>${d}</p><span class="more">לפרטים ←</span></a>`).join('');
$('#why').innerHTML = [
  ['shield', 'בטוח ונקי', 'מתקנים בבדיקה תקופתית וניקיון יומי', 'cherry'],
  ['sparkles', 'צבעוני ושמח', 'מתחמי משחק לכל גיל', 'tangerine'],
  ['crown', 'כל ילד הוא מלך', 'צוות חם שמכיר את הילדים', 'royal'],
].map(([ic, t, d, col]) => `<div><span class="dot bg-${col}">${ICONS[ic]}</span><span><h3>${esc(t)}</h3><p>${esc(d)}</p></span></div>`).join('');
if (s.address) $('#where-map').innerHTML = `<p class="center" style="margin-top:0"><span class="hl-text">${esc(s.address)}${s.parkingNote ? ` · ${esc(s.parkingNote)}` : ''}</span></p>${mapBlock(s, 300)}`;
else $('#where').hidden = true;
const promos = (c?.promotions || []).slice(0, 3);
if (promos.length) {
  $('#home-promos').innerHTML = promos.map((p) => promoCard(p, s)).join('');
  bindShare($('#home-promos'));
  $('#promos-sec').hidden = false;
}

// The business details for Google (LocalBusiness structured data) are added to the HTML by netlify/edge-functions/home-structured-data.mjs
