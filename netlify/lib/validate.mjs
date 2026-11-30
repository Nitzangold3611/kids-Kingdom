// Checks a content document before it is saved. Returns a list of Hebrew error messages.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v) => typeof v === 'string';

export function validateContent(c) {
  const e = [];
  if (!c || typeof c !== 'object') return ['מסמך לא תקין'];
  const s = c.settings || {};
  if (!str(s.name) || !s.name.trim()) e.push('הגדרות: חסר שם העסק');
  if (s.email && !EMAIL.test(s.email)) e.push('הגדרות: כתובת המייל לא תקינה');

  if (!Array.isArray(c.hours) || c.hours.length !== 7) e.push('שעות פעילות: חסרים ימים');
  else
    c.hours.forEach((h) => {
      if (h.closed) return;
      const day = `יום ${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'][h.day]}׳`;
      if (!TIME.test(h.open || '') || !TIME.test(h.close || '')) e.push(`שעות פעילות: ${day} – שעת פתיחה/סגירה חסרה`);
      if ((h.open2 || h.close2) && (!TIME.test(h.open2 || '') || !TIME.test(h.close2 || ''))) e.push(`שעות פעילות: ${day} – משמרת שנייה לא שלמה`);
    });
  (c.specialHours || []).forEach((h) => {
    if (!DATE.test(h.date || '')) e.push('שעות מיוחדות: תאריך חסר');
    else if (!h.closed && (!TIME.test(h.open || '') || !TIME.test(h.close || ''))) e.push(`שעות מיוחדות ${h.date}: שעות חסרות (או לסמן "סגור")`);
  });

  (c.topics || []).forEach((t) => {
    if (!str(t.name) || !t.name.trim()) e.push('נושא פנייה בלי שם');
    (t.email || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((m) => { if (!EMAIL.test(m)) e.push(`נושא "${t.name}": מייל לא תקין (${m})`); });
  });
  if (!(c.topics || []).some((t) => t.active)) e.push('צריך לפחות נושא פנייה פעיל אחד');

  (c.eventTypes || []).forEach((x) => {
    if (!str(x.name) || !x.name.trim()) e.push('סוג אירוע בלי שם');
    if (x.priceFrom != null && !(Number(x.priceFrom) >= 0)) e.push(`אירוע "${x.name}": מחיר לא תקין`);
    (x.extras || []).forEach((ex) => { if (!ex.name || !(Number(ex.price) >= 0)) e.push(`אירוע "${x.name}": תוספת לא תקינה ("${ex.name || ''}")`); });
  });

  const catIds = new Set((c.menu?.categories || []).map((x) => x.id));
  (c.menu?.categories || []).forEach((x) => { if (!str(x.name) || !x.name.trim()) e.push('קטגוריה בלי שם'); });
  (c.menu?.items || []).forEach((x) => {
    if (!str(x.name) || !x.name.trim()) e.push('פריט בתפריט בלי שם');
    if (!(Number(x.price) >= 0)) e.push(`"${x.name}": מחיר לא תקין`);
    if (!catIds.has(x.categoryId)) e.push(`"${x.name}": לא נבחרה קטגוריה`);
  });

  (c.cardTypes || []).forEach((x) => {
    if (!str(x.name) || !x.name.trim()) e.push('סוג כרטיסייה בלי שם');
    if (!(Number.isInteger(x.entries) && x.entries > 0)) e.push(`"${x.name}": מספר כניסות לא תקין`);
    if (!(Number(x.validMonths) > 0)) e.push(`"${x.name}": תוקף לא תקין`);
  });

  const r = c.eventRules || {};
  if (r.maxPerDay != null && !(Number(r.maxPerDay) >= 1)) e.push('יומן: מספר אירועים ביום חייב להיות לפחות 1');
  for (const k of ['afterschool', 'about']) if (!c.pages?.[k]?.title) e.push(`עמוד ${k === 'about' ? 'אודות' : 'צהרון'}: חסרה כותרת`);
  return e;
}
