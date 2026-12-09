// GET /sitemap.xml – the public pages + one page per active promotion, always on the real domain.
import { loadContent, publicContent, setEnvFromContext } from '../lib/store.mjs';

const SITE = 'https://kids-kingdom.co.il';
const PAGES = ['/', '/events', '/afterschool', '/cafeteria', '/promos', '/punch-card', '/club', '/about', '/contact', '/accessibility', '/terms', '/privacy'];

export default async (req, context) => {
  setEnvFromContext(context);
  const c = publicContent(await loadContent());
  const urls = [...PAGES, ...(c.promotions || []).map((p) => `/promos/${encodeURIComponent(p.slug || p.id)}`)];
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod>${u === '/' ? '<priority>1.0</priority>' : ''}</url>`).join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=3600' } });
};

export const config = { path: '/sitemap.xml' };
