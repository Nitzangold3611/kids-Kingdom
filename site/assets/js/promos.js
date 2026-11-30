import { initLayout, $, pageHero, promoCard, bindShare } from './common.js';

const c = await initLayout();
$('#hero').outerHTML = pageHero('מבצעים', 'כל ההטבות וההפתעות של ממלכת הילדים במקום אחד.', 'cherry');
const list = c?.promotions || [];
$('#promos').innerHTML = list.length ? list.map((p) => promoCard(p, c.settings)).join('') : '<p class="empty">כרגע אין מבצעים פעילים – שווה לחזור לבדוק 🎈</p>';
bindShare($('#promos'));
// opened from a shared link (/promos/<slug>): bring that promotion into view and highlight it
const slug = document.body.dataset.promo;
const card = slug && document.getElementById(`promo-${slug}`);
if (card) {
  card.classList.add('focus');
  requestAnimationFrame(() => card.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
}
