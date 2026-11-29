import "server-only";
import { isSupabaseConfigured } from "./supabase/env";
import { serverClient } from "./supabase/server";
import * as seed from "./seed";
import type { Inquiry } from "./types";

const DEMO_INQUIRIES: Inquiry[] = [
  { id: "i1", created_at: "2026-11-28T17:20:00Z", topic_id: "t2", topic_name: "אירועים וימי הולדת", name: "דנה לוי", phone: "050-1234567", email: "", message: "יום הולדת 6 לבת שלי", event_type: "יום הולדת מלכותי", event_date: "2026-12-18", kids_count: 22, child_age: "6", status: "new", internal_note: "" },
  { id: "i2", created_at: "2026-11-27T09:05:00Z", topic_id: "t3", topic_name: "צהרון", name: "יוסי כהן", phone: "052-7654321", email: "yossi@example.com", message: "יש מקום לכיתה א׳?", event_type: null, event_date: null, kids_count: null, child_age: "6", status: "in_progress", internal_note: "חזרתי אליו, ממתין לתשובה" },
];

/** Admin reads: everything, including hidden rows. Falls back to demo content. */
export async function adminRows<T>(table: string, order: string, fallback: T[]): Promise<T[]> {
  if (!isSupabaseConfigured) return fallback;
  const sb = await serverClient();
  const { data, error } = await sb.from(table).select("*").order(order);
  if (error) throw new Error(error.message);
  return data as T[];
}

export async function adminInquiries(): Promise<Inquiry[]> {
  if (!isSupabaseConfigured) return DEMO_INQUIRIES;
  const sb = await serverClient();
  const { data, error } = await sb.from("inquiries").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return data as Inquiry[];
}

export async function newInquiryCount() {
  if (!isSupabaseConfigured) return DEMO_INQUIRIES.filter((i) => i.status === "new").length;
  const sb = await serverClient();
  const { count } = await sb.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

export { seed };
