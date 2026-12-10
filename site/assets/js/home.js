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

// Structured data for Google (local business): name, address, phone, opening hours, social pages.
// Built from the business details and hours in the admin, so it stays up to date by itself.
if (c && s.name) {
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const addr = String(s.address || '').split(',').map((x) => x.trim()).filter(Boolean);
  const intl = (p) => (p ? `+972-${String(p).replace(/\D/g, '').replace(/^0/, '')}` : undefined);
  const origin = 'https://kids-kingdom.co.il';
  const ld = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'EntertainmentBusiness'],
    '@id': `${origin}/#business`,
    name: s.name,
    description: s.tagline || undefined,
    url: `${origin}/`,
    logo: `${origin}/assets/img/icon-512.png`,
    image: `${origin}/assets/img/logo.png`,
    telephone: intl(s.phone),
    email: s.email || undefined,
    address: addr.length ? { '@type': 'PostalAddress', streetAddress: addr[0], addressLocality: addr.slice(1).join(', ') || undefined, addressCountry: 'IL' } : undefined,
    hasMap: s.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.address}`)}` : undefined,
    openingHoursSpecification: (c.hours || []).filter((h) => !h.closed && h.open && h.close).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY[h.day], opens: h.open, closes: h.close })),
    sameAs: Object.values(s.socials || {}).filter((u) => /^https:\/\//.test(u || '')),
    areaServed: ['קריית ים', 'קריית מוצקין', 'קריית ביאליק', 'קריית אתא', 'חיפה'],
  };
  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.textContent = JSON.stringify(ld);
  document.head.append(el);
}
