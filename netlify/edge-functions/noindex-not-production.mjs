// Search engines may index only the real domain (kids-kingdom.co.il). Every other address of the same site –
// the test site dev--…, deploy previews, the old …netlify.app address – gets "noindex", so Google never lists them.
const PRODUCTION = /^(www\.)?kids-kingdom\.co\.il$/i;

export default async (req, context) => {
  const res = await context.next();
  if (!PRODUCTION.test(new URL(req.url).hostname)) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
};

export const config = { path: '/*', excludedPath: ['/assets/*', '/img/*', '/api/*', '/.netlify/*'] };
