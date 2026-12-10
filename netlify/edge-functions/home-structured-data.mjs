// Home page (/, /en/, /ru/): puts the business details for Google (LocalBusiness structured data) into the HTML itself,
// built from the business details and opening hours in the admin – so Google reads them without running the page's script.
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SITE = 'https://kids-kingdom.co.il';
// the playground's spot on the map (from Google Maps, 10.12.2026)
const GEO = { '@type': 'GeoCoordinates', latitude: 32.84974259556237, longitude: 35.07844434877276 };
const intl = (p) => (p ? `+972-${String(p).replace(/\D/g, '').replace(/^0/, '')}` : undefined);

export function businessLd(c) {
  const s = c?.settings || {};
  if (!s.name) return null;
  const addr = String(s.address || '').split(',').map((x) => x.trim()).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'EntertainmentBusiness',
    '@id': `${SITE}/#business`,
    name: s.name,
    description: s.tagline || undefined,
    url: `${SITE}/`,
    logo: `${SITE}/assets/img/icon-512.png`,
    image: `${SITE}/assets/img/logo.png`,
    telephone: intl(s.phone),
    email: s.email || undefined,
    address: addr.length ? { '@type': 'PostalAddress', streetAddress: addr[0], addressLocality: addr.slice(1).join(', ') || undefined, addressCountry: 'IL' } : undefined,
    geo: GEO,
    priceRange: '₪₪',
    hasMap: s.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.address}`)}` : undefined,
    openingHoursSpecification: (c.hours || []).filter((h) => !h.closed && h.open && h.close).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAY[h.day], opens: h.open, closes: h.close })),
    sameAs: Object.values(s.socials || {}).filter((u) => /^https:\/\//.test(u || '')),
    areaServed: ['קריית ים', 'קריית מוצקין', 'קריית ביאליק', 'קריית אתא', 'חיפה'],
  };
}

export default async (req, context) => {
  const res = await context.next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  try {
    const c = await fetch(new URL('/api/content', req.url)).then((r) => (r.ok ? r.json() : null));
    const ld = businessLd(c);
    if (!ld) return res;
    const html = (await res.text()).replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
    const headers = new Headers(res.headers);
    headers.delete('content-length');
    return new Response(html, { status: res.status, headers });
  } catch {
    return res;
  }
};

export const config = { path: ['/', '/en/', '/ru/', '/index.html', '/en/index.html', '/ru/index.html'] };
