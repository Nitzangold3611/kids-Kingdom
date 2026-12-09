// Optional email notification of a new inquiry to the topic's recipient (Brevo, like Parco's planned mailer).
// Env: BREVO_API_KEY, MAIL_FROM (an address verified in Brevo). Without them inquiries are only saved.
import { getEnvVar } from './auth.mjs';

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LABELS = { topic: 'נושא', name: 'שם', phone: 'טלפון', email: 'מייל', eventType: 'סוג אירוע', eventDate: 'תאריך מבוקש', kids: 'מספר ילדים', childAge: 'גיל', extras: 'תוספות', message: 'הודעה', lang: 'שפת האתר (כדאי לענות באותה שפה)' };

export async function notifyInquiry(to, inq, siteName) {
  const key = getEnvVar('BREVO_API_KEY');
  const from = getEnvVar('MAIL_FROM');
  if (!key || !from || !to) return false;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">${Object.entries(LABELS)
    .filter(([k]) => (Array.isArray(inq[k]) ? inq[k].length : inq[k]))
    .map(([k, l]) => `<p><b>${l}:</b> ${esc(Array.isArray(inq[k]) ? inq[k].join(', ') : inq[k])}</p>`)
    .join('')}</div>`;
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: from, name: siteName },
      to: to.split(',').map((e) => ({ email: e.trim() })).filter((e) => e.email),
      subject: `פנייה חדשה מהאתר – ${inq.topic}`,
      htmlContent: html,
      ...(inq.email ? { replyTo: { email: inq.email, name: inq.name } } : {}),
    }),
  });
  return res.ok;
}
