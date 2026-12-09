// /promos/<slug> (and /en/…, /ru/…) – the promotions page with SEO + share-preview tags (title, description, image) for one promotion.
import { loadContent, publicContent, setEnvFromContext } from '../lib/store.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

export default async (req, context) => {
  setEnvFromContext(context);
  const url = new URL(req.url);
  const parts = url.pathname.split('/');
  const lang = ['en', 'ru'].includes(parts[1]) ? parts[1] : 'he';
  const pre = lang === 'he' ? '' : `/${lang}`;
  const slug = decodeURIComponent(parts[lang === 'he' ? 2 : 3] || '');
  const c = publicContent(await loadContent());
  const p = c.promotions.find((x) => x.slug === slug);
  if (!p) return Response.redirect(new URL(`${pre}/promos`, url), 302);

  const page = await fetch(new URL(`${pre}/promos.html`, url));
  let html = await page.text();
  // translated texts: the admin's own translation (field_en / field_ru), else the site dictionary, else Hebrew
  const dict = lang === 'he' ? {} : (await fetch(new URL(`/assets/i18n/${lang}.json`, url)).then((r) => r.json()).catch(() => ({}))).strings || {};
  const tr = (k) => (lang !== 'he' && p[`${k}_${lang}`]) || dict[String(p[k] || '').trim()] || p[k];
  const site = dict[c.settings?.name || 'ממלכת הילדים'] || c.settings?.name || 'ממלכת הילדים';
  const title = `${clip(tr('seoTitle') || tr('title'), 70)} | ${site}`;
  const desc = clip(tr('seoDescription') || [tr('text'), /^\d[\d,.]*$/.test(String(tr('priceText') || '').trim()) ? `${String(tr('priceText')).trim()} ₪` : tr('priceText')].filter(Boolean).join(' – ') || tr('title'), 170);
  const imgSrc = p.ogImage || p.image;
  const image = imgSrc
    ? (imgSrc.startsWith('/img/') ? `${url.origin}/.netlify/images?url=${encodeURIComponent(imgSrc)}&w=1200&h=630&fit=cover&fm=jpg&q=80` : new URL(imgSrc, url).href)
    : `${url.origin}/assets/img/logo.png`;
  const path = `/promos/${encodeURIComponent(p.slug)}`;
  const canonical = `${url.origin}${pre}${path}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Offer', name: tr('title'), description: desc, url: canonical, image,
    ...(p.start ? { validFrom: p.start } : {}), ...(p.end ? { validThrough: p.end } : {}),
    offeredBy: { '@type': 'LocalBusiness', name: site, ...(c.settings?.address ? { address: c.settings.address } : {}), ...(c.settings?.phone ? { telephone: c.settings.phone } : {}) },
  };
  const meta = `<title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonical)}">
  ${[['he', ''], ['en', '/en'], ['ru', '/ru'], ['x-default', '']].map(([l, x]) => `<link rel="alternate" hreflang="${l}" href="${esc(url.origin + x + path)}">`).join('')}
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${esc(image)}">
  ${imgSrc ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}
  <meta name="twitter:card" content="${imgSrc ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${esc(image)}">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  html = html
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(/<meta property="og:(title|description|image|url)"[^>]*>\s*/g, '')
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<link rel="alternate" hreflang[^>]*>\s*/g, '')
    .replace('</head>', `  ${meta}\n</head>`)
    .replace('<body>', `<body data-promo="${esc(p.slug)}">`);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } });
};
export const config = { path: ['/promos/:slug', '/en/promos/:slug', '/ru/promos/:slug'] };
