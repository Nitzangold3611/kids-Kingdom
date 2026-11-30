// GET /api/availability?month=YYYY-MM  (or ?date=YYYY-MM-DD) – which dates can be booked for an event.
import { loadContent, setEnvFromContext } from '../lib/store.mjs';
import { availability, STATUS_MESSAGE } from '../lib/bookings.mjs';

export default async (req, context) => {
  setEnvFromContext(context);
  const u = new URL(req.url).searchParams;
  const headers = { 'Cache-Control': 'no-store' };
  const content = await loadContent();
  if (/^\d{4}-\d{2}-\d{2}$/.test(u.get('date') || '')) {
    const d = u.get('date');
    const r = await availability(content, d, d);
    const status = r.days[d];
    return Response.json({ date: d, status, message: status === 'open' ? '' : STATUS_MESSAGE[status] }, { headers });
  }
  const month = u.get('month') || '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return Response.json({ error: 'חודש לא תקין' }, { status: 400, headers });
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Response.json(await availability(content, `${month}-01`, `${month}-${String(last).padStart(2, '0')}`), { headers });
};
export const config = { path: '/api/availability' };
