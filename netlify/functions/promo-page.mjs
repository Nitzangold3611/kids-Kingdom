// /promos/<slug> – the promotions page with SEO + share-preview tags (title, description, image) for one promotion.
import { loadContent, publicContent, setEnvFromContext } from '../lib/store.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

export default async (req, context) => {
  setEnvFromContext(context);
  const url = new URL(req.url);
  const slug = decodeURIComponent(url.pathname.split('/')[2] || '');
  const c = publicContent(await loadContent());
  const p = c.promotions.find((x) => x.slug === slug);
  if (!p) return Response.redirect(new URL('/promos', url), 302);

  const page = await fetch(new URL('/promos.html', url));
  let html = await page.text();
  const site = c.settings?.name || 'ממלכת הילדים';
  const title = `${clip(p.seoTitle || p.title, 70)} | ${site}`;
  const desc = clip(p.seoDescription || [p.text, p.priceText].filter(Boolean).join(' – ') || p.title, 170);
  const imgSrc = p.ogImage || p.image;
  const image = imgSrc
    ? (imgSrc.startsWith('/img/') ? `${url.origin}/.netlify/images?url=${encodeURIComponent(imgSrc)}&w=1200&h=630&fit=cover&fm=jpg&q=80` : new URL(imgSrc, url).href)
    : `${url.origin}/assets/img/logo.png`;
  const canonical = `${url.origin}/promos/${encodeURIComponent(p.slug)}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Offer', name: p.title, description: desc, url: canonical, image,
    ...(p.start ? { validFrom: p.start } : {}), ...(p.end ? { validThrough: p.end } : {}),
    offeredBy: { '@type': 'LocalBusiness', name: site, ...(c.settings?.address ? { address: c.settings.address } : {}), ...(c.settings?.phone ? { telephone: c.settings.phone } : {}) },
  };
  const meta = `<title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(canonical)}">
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
    .replace('</head>', `  ${meta}\n</head>`)
    .replace('<body>', `<body data-promo="${esc(p.slug)}">`);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } });
};
export const config = { path: '/promos/:slug' };
