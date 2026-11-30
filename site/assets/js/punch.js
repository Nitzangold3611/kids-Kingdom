import { initLayout, $, esc, waLink, pageHero, ICONS } from './common.js';

const c = await initLayout();
$('#hero').outerHTML = pageHero('הכרטיסייה הדיגיטלית', 'בלי כרטיס נייר שהולך לאיבוד – כל הכניסות שלכם בטלפון.', 'grass');
$('#steps').innerHTML = [
  ['קונים בקופה', 'בוחרים כרטיסייה ומשלמים בדלפק', 'magenta'],
  ['מקבלים קישור בוואטסאפ', 'הכרטיסייה האישית שלכם – בלי אפליקציה ובלי סיסמה', 'sky'],
  ['מציגים את הקוד בכניסה', 'הצוות מנקב, ואתם רואים כמה כניסות נשארו', 'tangerine'],
].map(([t, d, col], i) => `<li><span class="n bg-${col}">${i + 1}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('');
$('#types').innerHTML = (c?.cardTypes || []).map((t) => `<div class="ctype"><h3>${esc(t.name)}</h3><p class="amt">${Number(t.price).toLocaleString('he-IL')} ₪</p><p class="muted" style="margin:0">${t.entries} כניסות · תוקף ${t.validMonths} חודשים</p></div>`).join('');
if (c?.settings.whatsapp)
  $('#lost').innerHTML = `<a class="btn btn-wa" href="${waLink(c.settings, 'היי, איבדתי את הקישור לכרטיסייה שלי, אפשר לשלוח שוב?')}" target="_blank" rel="noopener">${ICONS.whatsapp}שליחת הקישור שוב בוואטסאפ</a>`;
