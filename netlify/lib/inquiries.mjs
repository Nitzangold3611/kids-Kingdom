// Contact-form inquiries, one JSON per inquiry: inquiries/<iso time>-<id>
import crypto from 'node:crypto';
import { dataStore } from './store.mjs';

export const STATUS = { new: 'חדשה', in_progress: 'בטיפול', closed: 'נסגרה' };

export async function addInquiry(data) {
  const id = crypto.randomBytes(8).toString('hex');
  const createdAt = new Date().toISOString();
  const inq = { id, key: `inquiries/${createdAt}-${id}`, createdAt, status: 'new', note: '', ...data };
  await dataStore().setJSON(inq.key, inq);
  return inq;
}

export async function listInquiries(limit = 500) {
  const s = dataStore();
  const { blobs } = await s.list({ prefix: 'inquiries/' });
  const keys = blobs.map((b) => b.key).sort().reverse().slice(0, limit);
  return (await Promise.all(keys.map((k) => s.get(k, { type: 'json' })))).filter(Boolean);
}

async function findById(id) {
  const s = dataStore();
  const { blobs } = await s.list({ prefix: 'inquiries/' });
  const key = blobs.map((b) => b.key).find((k) => k.endsWith(`-${id}`));
  return key ? s.get(key, { type: 'json' }) : null;
}

export async function updateInquiry(id, { status, note }) {
  const inq = await findById(id);
  if (!inq) return null;
  if (status && STATUS[status]) inq.status = status;
  if (typeof note === 'string') inq.note = note.slice(0, 2000);
  await dataStore().setJSON(inq.key, inq);
  return inq;
}

export async function deleteInquiry(id) {
  const inq = await findById(id);
  if (inq) await dataStore().delete(inq.key);
  return !!inq;
}
