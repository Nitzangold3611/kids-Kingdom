// Afterschool / About – text pages edited in the admin. <body data-page="afterschool|about">
import { initLayout, $, esc, imgTag, richText, pageHero, afterschoolOn, url } from './common.js';
import { renderForm } from './form.js';

const slug = document.body.dataset.page;
const c = await initLayout();
const p = c?.pages?.[slug];
// the afterschool page can be switched off in the admin → its address leads to the home page
if (slug === 'afterschool' && c && !afterschoolOn(c)) location.replace(url('/'));
const color = slug === 'about' ? 'grass' : 'sky';
if (p) {
  document.title = `${p.title} | ${c.settings.name}`;
  $('#hero').outerHTML = pageHero(p.title, p.intro, color, slug === 'afterschool' ? '<a class="btn btn-white" href="#register">להרשמה והתעניינות</a>' : '');
  $('#body').innerHTML = richText(p.body);
  $('#pic').innerHTML = imgTag(p.image, p.title, color, '(max-width: 800px) 92vw, 620px');
  if (p.faq?.length)
    $('#faq').innerHTML = `<h2>שאלות נפוצות</h2>${p.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}`;
  if (slug === 'afterschool') {
    const topic = c.topics.find((t) => t.name.includes('צהרון')) || c.topics[0];
    renderForm($('#form'), { topics: c.topics, topicId: topic?.id, lockTopic: true, childAge: true, page: 'afterschool', submitLabel: 'שליחת התעניינות' });
  }
}
