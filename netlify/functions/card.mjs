// GET /api/card/:token – the customer's own punch card (the secret link is the key).
import { setEnvFromContext } from '../lib/store.mjs';
import { getCard, publicCard } from '../lib/cards.mjs';

export default async (req, context) => {
  setEnvFromContext(context);
  const card = await getCard(new URL(req.url).pathname.split('/').pop());
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (!card) return Response.json({ error: 'הכרטיסייה לא נמצאה' }, { status: 404, headers });
  return Response.json(publicCard(card), { headers });
};
export const config = { path: '/api/card/*' };
