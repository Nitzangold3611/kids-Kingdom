import { loadContent, publicContent, setEnvFromContext } from '../lib/store.mjs';

export default async (req, context) => {
  setEnvFromContext(context);
  return Response.json(publicContent(await loadContent()), {
    headers: { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=30, stale-while-revalidate=60' },
  });
};
export const config = { path: '/api/content' };
