import "server-only";
import { isSupabaseConfigured } from "./supabase/env";
import { serverClient } from "./supabase/server";

export type AdminCtx =
  | { mode: "demo"; role: "admin"; name: string }
  | { mode: "live"; role: "admin" | "cashier"; name: string; userId: string };

/** Who is using the admin area. Demo mode (no Supabase) is read-only. */
export async function getAdminCtx(): Promise<AdminCtx | null> {
  if (!isSupabaseConfigured) return { mode: "demo", role: "admin", name: "מצב הדגמה" };
  const sb = await serverClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: staff } = await sb.from("staff").select("role, name").eq("user_id", user.id).maybeSingle();
  if (!staff) return null;
  return { mode: "live", role: staff.role, name: staff.name || user.email || "", userId: user.id };
}

export class ActionError extends Error {}

export async function requireRole(role: "admin" | "staff") {
  const ctx = await getAdminCtx();
  if (!ctx) throw new ActionError("צריך להתחבר מחדש");
  if (ctx.mode === "demo") throw new ActionError("מצב הדגמה – שמירה תתאפשר אחרי חיבור מסד הנתונים");
  if (role === "admin" && ctx.role !== "admin") throw new ActionError("אין הרשאה לפעולה הזו");
  return { ctx, sb: await serverClient() };
}
