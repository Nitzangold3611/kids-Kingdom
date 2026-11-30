import { initLayout, $, esc, imgTag, pageHero } from './common.js';

const c = await initLayout();
const COLS = ['tangerine', 'sky', 'magenta', 'grass', 'cherry', 'sun'];
$('#hero').outerHTML = pageHero('הקפיטריה', 'קפה טוב להורים, פינוקים לילדים. ההזמנה והתשלום בדלפק.', 'tangerine');
const items = c?.menu.items || [];
const cats = (c?.menu.categories || []).filter((k) => items.some((i) => i.categoryId === k.id));
$('#cat-nav').innerHTML = `<div class="wrap"><ul>${cats.map((k, i) => `<li><a class="bg-${COLS[i % COLS.length]}" href="#cat-${esc(k.id)}">${esc(k.name)}</a></li>`).join('')}</ul></div>`;
$('#cats').innerHTML = cats.map((k, i) => {
  const col = COLS[i % COLS.length];
  return `<section class="cat" id="cat-${esc(k.id)}" style="--c:var(--${col})" aria-labelledby="h-${esc(k.id)}">
    <h2 id="h-${esc(k.id)}">${esc(k.name)}</h2>
    <div class="items">${items.filter((x) => x.categoryId === k.id).map((x) => `
      <article class="item ${x.available === false ? 'off' : ''}">
        <div class="media">${imgTag(x.image, x.name, col, '96px')}</div>
        <div class="body">
          <div class="top"><h3>${esc(x.name)}</h3><span class="price">${Number(x.price)} ₪</span></div>
          ${x.desc ? `<p class="desc">${esc(x.desc)}</p>` : ''}
          <div class="tags">${x.available === false ? '<span class="tag out">אזל היום</span>' : ''}${(x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        </div>
      </article>`).join('')}</div></section>`;
}).join('') || '<p class="empty">התפריט יעלה בקרוב</p>';
