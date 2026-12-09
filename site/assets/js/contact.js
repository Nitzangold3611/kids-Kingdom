import { initLayout, $, esc, ICONS, waLink, telLink, mapBlock, pageHero } from './common.js';
import { renderForm } from './form.js';

const c = await initLayout();
$('#hero').outerHTML = pageHero('צור קשר', 'בחרו נושא, השאירו פרטים – והפנייה תגיע ישר לאיש הצוות המתאים.', 'royal');
if (c) {
  const s = c.settings;
  const pre = new URLSearchParams(location.search).get('topic');
  renderForm($('#form'), { topics: c.topics, topicId: c.topics.find((t) => t.id === pre)?.id, page: 'contact' });
  $('#details').innerHTML = `<h2>פרטי התקשרות</h2>
    <ul class="contact-list">
      ${s.phone ? `<li><a href="${telLink(s.phone)}"><span style="color:var(--grass)">${ICONS.phone}</span><span dir="ltr">${esc(s.phone)}</span></a></li>` : ''}
      ${s.email ? `<li><a href="mailto:${esc(s.email)}"><span style="color:var(--sky)">${ICONS.mail}</span>${esc(s.email)}</a></li>` : ''}
      ${s.address ? `<li><span><span style="color:var(--magenta)">${ICONS.pin}</span>${esc(s.address)}</span></li>` : ''}
      ${s.parkingNote || s.parkingAddress ? `<li class="parking"><span><span style="color:var(--sky)">${ICONS.parking}</span><span>חניה${s.parkingNote ? `: ${esc(s.parkingNote)}` : ''}</span></span>${s.parkingAddress ? `<button type="button" class="link-btn" data-nav-parking>ניווט לחניה ←</button>` : ''}</li>` : ''}
    </ul>
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      ${s.whatsapp ? `<a class="btn btn-wa" href="${waLink(s)}" target="_blank" rel="noopener">${ICONS.whatsapp}וואטסאפ</a>` : ''}
    </div>
    <div style="margin-top:16px">${mapBlock(s, 240)}</div>`;
}
