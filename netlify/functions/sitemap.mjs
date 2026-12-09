// GET /sitemap.xml – the public pages + one page per active promotion, in Hebrew / English / Russian
// (with hreflang alternates), always on the real domain.
import { loadContent, publicContent, setEnvFromContext } from '../lib/store.mjs';

const SITE = 'https://kids-kingdom.co.il';
const PAGES = ['/', '/events', '/afterschool', '/cafeteria', '/promos', '/punch-card', '/club', '/about', '/contact', '/accessibility', '/terms', '/privacy'];

export default async (req, context) => {
  setEnvFromContext(context);
  const c = publicContent(await loadContent());
  const urls = [...PAGES.filter((u) => u !== '/afterschool' || c.pages?.afterschool?.enabled !== false), ...(c.promotions || []).map((p) => `/promos/${encodeURIComponent(p.slug || p.id)}`)];
  const today = new Date().toISOString().slice(0, 10);
  const alts = (u) => [['he', ''], ['en', '/en'], ['ru', '/ru'], ['x-default', '']].map(([l, pre]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${pre}${u === '/' && pre ? '/' : u}"/>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap((u) => ['', '/en', '/ru'].map((pre) => `  <url><loc>${SITE}${pre}${u === '/' && pre ? '/' : u}</loc>${alts(u)}<lastmod>${today}</lastmod>${u === '/' && !pre ? '<priority>1.0</priority>' : ''}</url>`)).join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=3600' } });
};

export const config = { path: '/sitemap.xml' };
