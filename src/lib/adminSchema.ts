// Field definitions for the generic admin editors. Shared by the client UI and
// the server actions (which use them to whitelist and coerce incoming values).

export type FieldType = "text" | "textarea" | "number" | "boolean" | "email" | "image" | "select" | "tags" | "color";
export type Field = { name: string; label: string; type: FieldType; required?: boolean; options?: { value: string; label: string }[]; help?: string };

export const COLOR_OPTIONS = [
  { value: "magenta", label: "מג׳נטה" },
  { value: "blue", label: "כחול" },
  { value: "green", label: "ירוק" },
  { value: "red", label: "אדום" },
  { value: "yellow", label: "צהוב" },
  { value: "orange", label: "כתום" },
];

export const TABLES = {
  contact_topics: {
    title: "נושאי פנייה",
    titleField: "name",
    fields: [
      { name: "name", label: "שם הנושא", type: "text", required: true },
      { name: "recipient_email", label: "מייל שמקבל את הפניות", type: "email" },
      { name: "sort_order", label: "סדר תצוגה", type: "number" },
      { name: "active", label: "מוצג באתר", type: "boolean" },
    ],
  },
  event_types: {
    title: "סוגי אירועים",
    titleField: "name",
    fields: [
      { name: "name", label: "שם האירוע", type: "text", required: true },
      { name: "short_description", label: "תיאור קצר", type: "textarea" },
      { name: "includes", label: "מה כלול (שורה לכל פריט)", type: "textarea" },
      { name: "duration", label: "משך", type: "text" },
      { name: "kids", label: "מספר ילדים", type: "text" },
      { name: "price_from", label: "מחיר החל מ־ (₪, ריק = בהתאמה אישית)", type: "number" },
      { name: "image_url", label: "תמונה", type: "image" },
      { name: "color", label: "צבע הכרטיס", type: "select", options: COLOR_OPTIONS },
      { name: "sort_order", label: "סדר תצוגה", type: "number" },
      { name: "active", label: "מוצג באתר", type: "boolean" },
    ],
  },
  menu_categories: {
    title: "קטגוריות תפריט",
    titleField: "name",
    fields: [
      { name: "name", label: "שם הקטגוריה", type: "text", required: true },
      { name: "sort_order", label: "סדר תצוגה", type: "number" },
    ],
  },
  menu_items: {
    title: "פריטי תפריט",
    titleField: "name",
    fields: [
      { name: "name", label: "שם הפריט", type: "text", required: true },
      { name: "category_id", label: "קטגוריה", type: "select", required: true },
      { name: "description", label: "תיאור", type: "text" },
      { name: "price", label: "מחיר (₪)", type: "number", required: true },
      { name: "image_url", label: "תמונה", type: "image" },
      { name: "tags", label: "תגיות (מופרדות בפסיק)", type: "tags", help: "לדוגמה: טבעוני, ללא גלוטן" },
      { name: "sort_order", label: "סדר תצוגה", type: "number" },
      { name: "available", label: "זמין היום", type: "boolean" },
    ],
  },
  special_hours: {
    title: "שעות מיוחדות (חגים וחופשות)",
    titleField: "label",
    fields: [
      { name: "date", label: "תאריך (YYYY-MM-DD)", type: "text", required: true },
      { name: "label", label: "סיבה (למשל ערב חג)", type: "text" },
      { name: "closed", label: "סגור כל היום", type: "boolean" },
      { name: "open_time", label: "פתיחה", type: "text" },
      { name: "close_time", label: "סגירה", type: "text" },
    ],
  },
  punch_card_types: {
    title: "סוגי כרטיסיות",
    titleField: "name",
    fields: [
      { name: "name", label: "שם", type: "text", required: true },
      { name: "entries", label: "מספר כניסות", type: "number", required: true },
      { name: "price", label: "מחיר (₪)", type: "number" },
      { name: "valid_months", label: "תוקף (חודשים)", type: "number" },
      { name: "sort_order", label: "סדר תצוגה", type: "number" },
      { name: "active", label: "מוצג באתר", type: "boolean" },
    ],
  },
} satisfies Record<string, { title: string; titleField: string; fields: Field[] }>;

export type TableName = keyof typeof TABLES;

export function coerce(fields: Field[], input: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = input[f.name];
    switch (f.type) {
      case "number":
        out[f.name] = v === "" || v === null || v === undefined ? null : Number(v);
        if (Number.isNaN(out[f.name])) throw new Error(`${f.label}: מספר לא תקין`);
        break;
      case "boolean":
        out[f.name] = Boolean(v);
        break;
      case "tags":
        out[f.name] = Array.isArray(v) ? v.map(String) : String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
        break;
      default:
        out[f.name] = v === null || v === undefined ? "" : String(v).slice(0, 5000);
    }
    if (f.required && (out[f.name] === "" || out[f.name] === null)) throw new Error(`נא למלא: ${f.label}`);
  }
  return out;
}
