// Generates supabase/seed.sql from src/lib/seed.ts:  npx tsx scripts/make-seed-sql.ts
import { writeFileSync } from "node:fs";
import * as s from "../src/lib/seed";

const lit = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)) return `array[${v.map(lit).join(",")}]::text[]`;
  if (typeof v === "object" && v && "json" in v) return `${lit(JSON.stringify((v as { json: unknown }).json))}::jsonb`;
  if (typeof v === "object") return `${lit(JSON.stringify(v))}::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};
const insert = (table: string, rows: Record<string, unknown>[], omit: string[] = ["id"]) =>
  rows.map((r) => {
    const cols = Object.keys(r).filter((k) => !omit.includes(k));
    return `insert into ${table} (${cols.join(", ")}) values (${cols.map((c) => lit(r[c])).join(", ")});`;
  }).join("\n");

const catVar = (id: string) => s.seedMenuCategories.find((c) => c.id === id)!.name;
const out = [
  "-- Placeholder content (same as the site's demo mode). Run once after schema.sql, then edit from /admin.",
  `update settings set data = ${lit(s.seedSettings)} where id = 1;`,
  ...s.seedHours.map((h) => `update opening_hours set open_time=${lit(h.open_time)}, close_time=${lit(h.close_time)}, open_time_2=${lit(h.open_time_2)}, close_time_2=${lit(h.close_time_2)}, note=${lit(h.note)} where day=${h.day};`),
  insert("contact_topics", s.seedTopics),
  insert("event_types", s.seedEventTypes),
  ...Object.values(s.seedPages).map((p) => insert("pages", [{ ...p, faq: { json: p.faq } }], []) .replace(/;$/, " on conflict (slug) do nothing;")),
  insert("menu_categories", s.seedMenuCategories),
  ...s.seedMenuItems.map((m) => {
    const { id: _id, category_id, ...rest } = m;
    void _id;
    const cols = Object.keys(rest);
    return `insert into menu_items (category_id, ${cols.join(", ")}) select id, ${cols.map((c) => lit((rest as Record<string, unknown>)[c])).join(", ")} from menu_categories where name = ${lit(catVar(category_id))} limit 1;`;
  }),
  insert("punch_card_types", s.seedPunchCardTypes),
].join("\n\n");
writeFileSync("supabase/seed.sql", out + "\n");
console.log("wrote supabase/seed.sql");
