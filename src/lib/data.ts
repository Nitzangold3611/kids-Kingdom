// Public content reads. Cached and tagged "content"; every admin save calls
// updateTag("content") so changes show on the site immediately, without a deploy.
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "./supabase/env";
import { publicClient } from "./supabase/public";
import * as seed from "./seed";
import type {
  ContactTopic,
  ContentPage,
  EventType,
  MenuCategory,
  MenuItem,
  OpeningHour,
  PunchCardType,
  Settings,
  SpecialHour,
} from "./types";

export const CONTENT_TAG = "content";

async function rows<T>(table: string, order: string, fallback: T[], filter?: Record<string, unknown>): Promise<T[]> {
  if (!isSupabaseConfigured) return fallback;
  let q = publicClient().from(table).select("*").order(order);
  for (const [k, v] of Object.entries(filter ?? {})) q = q.eq(k, v);
  const { data, error } = await q;
  if (error) {
    console.error(`[data] ${table}:`, error.message);
    return fallback;
  }
  return data as T[];
}

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  if (!isSupabaseConfigured) return seed.seedSettings;
  const { data } = await publicClient().from("settings").select("data").eq("id", 1).maybeSingle();
  return { ...seed.seedSettings, ...(data?.data ?? {}) };
}

export async function getOpeningHours(): Promise<OpeningHour[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return rows<OpeningHour>("opening_hours", "day", seed.seedHours);
}

export async function getSpecialHours(): Promise<SpecialHour[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return rows<SpecialHour>("special_hours", "date", seed.seedSpecialHours);
}

export async function getContactTopics(): Promise<ContactTopic[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return rows<ContactTopic>("contact_topics", "sort_order", seed.seedTopics, { active: true });
}

export async function getEventTypes(): Promise<EventType[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return rows<EventType>("event_types", "sort_order", seed.seedEventTypes, { active: true });
}

export async function getPage(slug: ContentPage["slug"]): Promise<ContentPage> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  if (!isSupabaseConfigured) return seed.seedPages[slug];
  const { data } = await publicClient().from("pages").select("*").eq("slug", slug).maybeSingle();
  return (data as ContentPage) ?? seed.seedPages[slug];
}

export async function getMenu(): Promise<{ categories: MenuCategory[]; items: MenuItem[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  const [categories, items] = await Promise.all([
    rows<MenuCategory>("menu_categories", "sort_order", seed.seedMenuCategories),
    rows<MenuItem>("menu_items", "sort_order", seed.seedMenuItems),
  ]);
  return { categories, items };
}

export async function getPunchCardTypes(): Promise<PunchCardType[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  return rows<PunchCardType>("punch_card_types", "sort_order", seed.seedPunchCardTypes, { active: true });
}
