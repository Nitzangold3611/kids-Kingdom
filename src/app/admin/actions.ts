"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ActionError, requireRole } from "@/lib/admin";
import { coerce, TABLES, type TableName } from "@/lib/adminSchema";
import { CONTENT_TAG } from "@/lib/data";
import { normalizeIlPhone } from "@/lib/phone";
import { serverClient } from "@/lib/supabase/server";
import type { ContentPage, OpeningHour, Settings } from "@/lib/types";

export type Result = { ok: true; message?: string; data?: unknown } | { ok: false; message: string };

async function run(fn: () => Promise<Result | void>): Promise<Result> {
  try {
    return (await fn()) ?? { ok: true, message: "נשמר" };
  } catch (e) {
    if (e instanceof ActionError || e instanceof Error) return { ok: false, message: e.message };
    return { ok: false, message: "שגיאה לא צפויה" };
  }
}

function check<T extends { error: { message: string } | null }>(res: T) {
  if (res.error) throw new Error(res.error.message);
  return res;
}

// ── generic content tables ──
export async function saveRow(table: TableName, id: string | null, values: Record<string, unknown>): Promise<Result> {
  return run(async () => {
    const def = TABLES[table];
    if (!def) throw new Error("טבלה לא מוכרת");
    const { sb } = await requireRole("admin");
    const row = coerce(def.fields, values);
    const res = id
      ? check(await sb.from(table).update(row).eq("id", id).select().single())
      : check(await sb.from(table).insert(row).select().single());
    updateTag(CONTENT_TAG);
    return { ok: true, message: "נשמר", data: res.data };
  });
}

export async function deleteRow(table: TableName, id: string): Promise<Result> {
  return run(async () => {
    if (!TABLES[table]) throw new Error("טבלה לא מוכרת");
    const { sb } = await requireRole("admin");
    check(await sb.from(table).delete().eq("id", id));
    updateTag(CONTENT_TAG);
    return { ok: true, message: "נמחק" };
  });
}

// ── singletons ──
const SETTINGS_KEYS: (keyof Settings)[] = [
  "business_name", "tagline", "address", "lat", "lng", "parking_note", "phone", "email", "whatsapp_number",
  "whatsapp_default_message", "facebook_url", "instagram_url", "announcement", "entry_price_note",
];

export async function saveSettings(values: Partial<Settings>): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("admin");
    const data: Record<string, unknown> = {};
    for (const k of SETTINGS_KEYS) {
      if (k === "lat" || k === "lng") {
        const n = Number(values[k]);
        if (!Number.isFinite(n)) throw new Error("קואורדינטות לא תקינות");
        data[k] = n;
      } else if (k === "whatsapp_number") {
        data[k] = normalizeIlPhone(String(values[k] ?? ""));
      } else data[k] = String(values[k] ?? "").slice(0, 1000);
    }
    check(await sb.from("settings").upsert({ id: 1, data }));
    updateTag(CONTENT_TAG);
  });
}

export async function saveHours(hours: OpeningHour[]): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("admin");
    const t = (v: string | null) => (v && /^\d{2}:\d{2}$/.test(v) ? v : null);
    for (const h of hours) {
      check(
        await sb.from("opening_hours").update({
          open_time: t(h.open_time), close_time: t(h.close_time),
          open_time_2: t(h.open_time_2), close_time_2: t(h.close_time_2), note: String(h.note ?? "").slice(0, 200),
        }).eq("day", h.day),
      );
    }
    updateTag(CONTENT_TAG);
  });
}

export async function savePage(page: ContentPage): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("admin");
    if (!["afterschool", "about"].includes(page.slug)) throw new Error("עמוד לא מוכר");
    check(await sb.from("pages").upsert({
      slug: page.slug, title: page.title, intro: page.intro, body: page.body, image_url: page.image_url,
      faq: page.faq.filter((f) => f.q.trim()).map((f) => ({ q: f.q.trim(), a: f.a.trim() })),
    }));
    updateTag(CONTENT_TAG);
  });
}

// ── inquiries ──
export async function updateInquiry(id: string, status: string, internal_note: string): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("staff");
    if (!["new", "in_progress", "closed"].includes(status)) throw new Error("סטטוס לא תקין");
    check(await sb.from("inquiries").update({ status, internal_note: internal_note.slice(0, 2000) }).eq("id", id));
  });
}

// ── punch cards ──
export async function findCards(query: string): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("staff");
    const q = query.trim();
    if (!q) throw new Error("נא להזין טלפון או קוד");
    let customerIds: string[] = [];
    if (/^[0-9\-+ ]{9,}$/.test(q)) {
      const { data } = check(await sb.from("customers").select("id").eq("phone", normalizeIlPhone(q)));
      customerIds = (data ?? []).map((c) => c.id);
    }
    const sel = "id, code, type_name, total, remaining, expires_at, created_at, customers(name, phone), punches(id, qty, created_at, undone)";
    const res = customerIds.length
      ? check(await sb.from("punch_cards").select(sel).in("customer_id", customerIds).order("created_at", { ascending: false }))
      : check(await sb.from("punch_cards").select(sel).eq("code", q.toUpperCase()));
    return { ok: true, data: res.data ?? [] };
  });
}

export async function issueCard(phone: string, name: string, typeId: string): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("staff");
    const p = normalizeIlPhone(phone);
    if (!/^9725\d{8}$/.test(p)) throw new Error("מספר נייד לא תקין");
    const res = check(await sb.rpc("issue_card", { p_phone: p, p_name: name.trim(), p_type: typeId }));
    return { ok: true, message: "הכרטיסייה הונפקה", data: res.data };
  });
}

export async function punch(cardId: string, qty: number): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("staff");
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new Error("כמות לא תקינה");
    const res = check(await sb.rpc("punch_card", { p_card: cardId, p_qty: qty }));
    return { ok: true, message: `נוקב! נשארו ${res.data}`, data: res.data };
  });
}

export async function undoPunch(punchId: string): Promise<Result> {
  return run(async () => {
    const { sb } = await requireRole("staff");
    const res = check(await sb.rpc("undo_punch", { p_punch: punchId }));
    return { ok: true, message: `הניקוב בוטל. נשארו ${res.data}`, data: res.data };
  });
}

// ── auth ──
export async function signOut() {
  const sb = await serverClient();
  await sb.auth.signOut();
  redirect("/admin/login");
}
