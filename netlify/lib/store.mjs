// Data access. All site content lives in one JSON document ("content") in Netlify Blobs;
// inquiries and punch cards are separate keys; uploaded images live in their own store.
import { getStore } from '@netlify/blobs';
import sample from '../../data/content.sample.json' with { type: 'json' };

const DATA_STORE = 'kk-data';
const IMAGE_STORE = 'kk-images'; // shared by all environments – keys are unique and never change
const HISTORY_KEEP = 30;

/**
 * Which environment this request runs in: 'production' or 'dev'. The dev site (branch `dev`)
 * keeps its own content, inquiries and cards. Env var DATA_ENV wins; otherwise the deploy context decides.
 */
let currentEnv = 'production';
export function setEnvFromContext(context) {
  const forced = (globalThis.Netlify?.env?.get?.('DATA_ENV') ?? process.env.DATA_ENV ?? '').trim();
  const ctx = context?.deploy?.context || process.env.CONTEXT || '';
  currentEnv = forced || (['branch-deploy', 'deploy-preview', 'dev'].includes(ctx) ? 'dev' : 'production');
  return currentEnv;
}
export const getEnv = () => currentEnv;

const dataStoreName = (env = currentEnv) => (env === 'production' ? DATA_STORE : `${DATA_STORE}-${env}`);
export const dataStore = (env) => getStore({ name: dataStoreName(env), consistency: 'strong' });
export const imageStore = () => getStore({ name: IMAGE_STORE, consistency: 'strong' });

/** Full content document (admin view). Falls back to the bundled sample until the first save. */
export async function loadContent(env) {
  const c = await dataStore(env).get('content', { type: 'json' });
  return c || structuredClone(sample);
}

export async function saveContent(content) {
  const s = dataStore();
  await s.setJSON('content', content);
  await s.setJSON(`history/${new Date().toISOString()}-v${content.version}`, content);
  const { blobs } = await s.list({ prefix: 'history/' });
  const old = blobs.map((b) => b.key).sort().slice(0, Math.max(0, blobs.length - HISTORY_KEEP));
  await Promise.all(old.map((k) => s.delete(k)));
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });

export const CLUB_DEFAULTS = {
  enabled: true,
  title: 'מועדון הלקוחות של ממלכת הילדים',
  text: 'מצטרפים בחינם ומקבלים ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה – ישר למייל.',
  perks: '🎁 הטבת הצטרפות בביקור הבא\n🎂 הפתעה ליום ההולדת של הילד/ה\n🔥 מבצעים לחברי המועדון בלבד',
  welcome: 'שמחים שהצטרפתם! מעכשיו תקבלו ראשונים את המבצעים, ההטבות וההפתעות של המשחקייה.',
};

/** What the public site may see: hidden rows removed, topics without their recipient emails. */
export function publicContent(c) {
  const today = todayISO();
  const cats = [...c.menu.categories].sort(byOrder);
  return {
    env: currentEnv,
    version: c.version,
    sample: !!c.sample,
    settings: c.settings,
    hours: c.hours,
    specialHours: (c.specialHours || []).filter((s) => s.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1)),
    topics: c.topics.filter((t) => t.active).sort(byOrder).map(({ id, name }) => ({ id, name })),
    eventTypes: c.eventTypes.filter((e) => e.active).sort(byOrder),
    pages: c.pages,
    menu: { categories: cats, items: [...c.menu.items].sort(byOrder) },
    cardTypes: c.cardTypes.filter((t) => t.active).sort(byOrder),
    club: { enabled: c.club?.enabled !== false, title: c.club?.title || CLUB_DEFAULTS.title, text: c.club?.text ?? CLUB_DEFAULTS.text, perks: c.club?.perks ?? CLUB_DEFAULTS.perks },
    // active and within dates
    promotions: (c.promotions || [])
      .filter((p) => p.active && (!p.start || p.start <= today) && (!p.end || p.end >= today))
      .sort(byOrder)
      .map(({ days, ...p }) => ({ ...p, slug: p.slug || p.id })),
  };
}
