// /promos – all promotions (short cards); /promos/<slug> – the promotion's own landing page (full text, gallery, button).
import { initLayout, $, esc, pageHero, promoCard, promoCta, promoWhen, priceFmt, shareBar, bindShare, imgTag, imgUrl, richText, url, ICONS } from './common.js';

const c = await initLayout();
const list = c?.promotions || [];
const slug = document.body.dataset.promo;
const p = slug && list.find((x) => x.slug === slug);

if (p) landing(p);
else {
  $('#hero').outerHTML = pageHero('מבצעים', 'כל ההטבות וההפתעות של ממלכת הילדים במקום אחד.', 'cherry');
  $('#promos').innerHTML = list.length ? list.map((x) => promoCard(x, c.settings)).join('') : '<p class="empty">כרגע אין מבצעים פעילים – שווה לחזור לבדוק 🎈</p>';
  bindShare($('#promos'));
}

function landing(p) {
  const pics = [p.image, ...(p.images || [])].filter(Boolean);
  const big = (i) => imgTag(pics[i], p.title, p.color, '(max-width: 900px) 94vw, 720px').replace('loading="lazy"', 'loading="eager" fetchpriority="high"');
  const color = esc(p.color || 'magenta');
  const others = list.filter((x) => x !== p);
  $('main').innerHTML = `
    <nav class="wrap pl-crumbs" aria-label="מיקום באתר"><a href="${url('/promos')}">→ לכל המבצעים</a></nav>
    <section class="section pl-top"><div class="wrap promo-land c-${color}">
      <div class="pl-gallery">
        ${pics.length ? `<div class="pl-main">${big(0)}</div>` : `<div class="pl-main pl-ph c-${color}" aria-hidden="true">${ICONS.gift}</div>`}
        ${pics.length > 1 ? `<div class="pl-thumbs" role="group" aria-label="תמונות המבצע">${pics.map((src, i) => `<button type="button" class="pl-thumb" data-pic="${i}" aria-label="תמונה ${i + 1} מתוך ${pics.length}" aria-pressed="${i === 0}"><img src="${imgUrl(src, 200)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      </div>
      <div class="panel pl-info">
        <span class="kicker">🎉 מבצע${promoWhen(p) ? ` · ${esc(promoWhen(p))}` : ''}</span>
        <h1>${esc(p.title)}</h1>
        ${p.text ? `<p class="pl-lead">${esc(p.text)}</p>` : ''}
        <div class="promo-buy">${p.priceText ? `<span class="promo-price">${esc(priceFmt(p.priceText))}</span>` : ''}<div class="promo-cta">${promoCta(p, c.settings)}</div></div>
        ${shareBar(p)}
      </div>
    </div></section>
    ${p.body ? `<section class="section"><div class="wrap"><div class="panel rich pl-body">${richText(p.body)}</div></div></section>` : ''}
    ${others.length ? `<section class="section"><div class="wrap"><h2 class="section-title center">עוד מבצעים</h2><div class="promo-grid">${others.map((x) => promoCard(x, c.settings)).join('')}</div></div></section>` : ''}`;
  bindShare($('main'));
  // gallery: a thumbnail shows that picture in the big frame
  const main = $('.pl-main');
  $('.pl-thumbs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pic]');
    if (!b) return;
    main.innerHTML = big(Number(b.dataset.pic));
    document.querySelectorAll('.pl-thumb').forEach((t) => t.setAttribute('aria-pressed', String(t === b)));
  });
}
