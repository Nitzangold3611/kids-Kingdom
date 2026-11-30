import { initLayout, $, esc, imgTag, fmt, pageHero } from './common.js';
import { renderForm } from './form.js';

const c = await initLayout();
const COLOR = { magenta: 'magenta', sky: 'sky', blue: 'sky', grass: 'grass', green: 'grass', cherry: 'cherry', sun: 'sun', tangerine: 'tangerine' };
$('#hero').outerHTML = pageHero('אירועים וימי הולדת', 'חוגגים בממלכה! בחרו את סוג האירוע ונבנה יחד חגיגה שהילדים יזכרו.', 'magenta', '<a class="btn btn-white" href="#book">לבדיקת תאריך</a>');
$('#types').innerHTML = (c?.eventTypes || []).map((e) => {
  const col = COLOR[e.color] || 'magenta';
  return `<article class="event c-${col}">
    <div class="media">${imgTag(e.image, e.name, col)}</div>
    <div class="body">
      <h2>${esc(e.name)}</h2>
      <p class="muted" style="margin:0">${esc(e.short || '')}</p>
      <div class="chips">${e.duration ? `<span class="chip">⏱ ${esc(e.duration)}</span>` : ''}${e.kids ? `<span class="chip">👧 ${esc(e.kids)}</span>` : ''}</div>
      ${e.includes?.length ? `<ul class="checks">${e.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${e.extras?.length ? `<p class="extras-title">תוספות אפשריות</p><ul class="extras-list">${e.extras.map((x) => `<li><span>${esc(x.name)}</span><span>${x.price} ₪${x.perKid ? ' לילד' : ''}</span></li>`).join('')}</ul>` : ''}
      <p class="price">${e.priceFrom != null && e.priceFrom !== '' ? `החל מ-${fmt(e.priceFrom)}` : 'מחיר בהתאמה אישית'}</p>
    </div></article>`;
}).join('') || '<p class="empty">בקרוב</p>';
import('./availability.js').then((m) => m.availabilityCalendar($('#avail'), (d) => {
  $('#form').pickDate?.(d);
  // side by side on wide screens – scroll to the form only when it is below the calendar
  if (matchMedia('(max-width: 980px)').matches) $('#book-form').scrollIntoView({ behavior: 'smooth' });
}));
if (c) {
  const topic = c.topics.find((t) => t.name.includes('אירוע')) || c.topics[0];
  renderForm($('#form'), { topics: c.topics, topicId: topic?.id, lockTopic: true, eventTypes: c.eventTypes, page: 'events', submitLabel: 'שליחת בקשה לאירוע' });
}
