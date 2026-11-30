import { initLayout, $, pageHero, promoCard } from './common.js';

const c = await initLayout();
$('#hero').outerHTML = pageHero('מבצעים', 'כל ההטבות וההפתעות של ממלכת הילדים במקום אחד.', 'cherry');
const list = c?.promotions || [];
$('#promos').innerHTML = list.length ? list.map((p) => promoCard(p, c.settings)).join('') : '<p class="empty">כרגע אין מבצעים פעילים – שווה לחזור לבדוק 🎈</p>';
