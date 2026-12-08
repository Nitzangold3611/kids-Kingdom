// GET /api/card-manifest/:token – a home-screen manifest for one customer's punch card, so the saved icon
// opens that card (/k/<token>) with the card icon, and not the site's home page.
import { TOKEN_RE } from '../lib/cards.mjs';

export default async (req) => {
  const token = new URL(req.url).pathname.split('/').pop();
  if (!TOKEN_RE.test(token)) return new Response('not found', { status: 404 });
  const icon = (src, sizes, purpose) => ({ src, sizes, type: 'image/png', purpose });
  return Response.json(
    {
      id: `/k/${token}`,
      name: 'הכרטיסייה שלי – ממלכת הילדים',
      short_name: 'הכרטיסייה שלי',
      lang: 'he',
      dir: 'rtl',
      start_url: `/k/${token}`,
      scope: `/k/${token}`,
      display: 'standalone',
      background_color: '#fff6e0',
      theme_color: '#d6339a',
      icons: [icon('/assets/img/card-icon-192.png', '192x192', 'any'), icon('/assets/img/card-icon-512.png', '512x512', 'any'), icon('/assets/img/card-icon-maskable-512.png', '512x512', 'maskable')],
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  );
};

export const config = { path: '/api/card-manifest/*' };
