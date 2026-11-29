import type { OpeningHour, SpecialHour } from "./types";

export const DAY_NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export function shiftsOf(h: Pick<OpeningHour, "open_time" | "close_time" | "open_time_2" | "close_time_2">) {
  const s: [string, string][] = [];
  if (h.open_time && h.close_time) s.push([h.open_time, h.close_time]);
  if (h.open_time_2 && h.close_time_2) s.push([h.open_time_2, h.close_time_2]);
  return s;
}

export function formatShifts(h: OpeningHour) {
  const s = shiftsOf(h);
  return s.length ? s.map(([a, b]) => `${a}–${b}`).join(" · ") : "סגור";
}

/** Current date/time parts in Israel time, regardless of the visitor's timezone. */
export function israelNow(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour").replace("24", "00")}:${get("minute")}`, day: wd };
}

export function openStatus(hours: OpeningHour[], special: SpecialHour[], now = israelNow()) {
  const sp = special.find((s) => s.date === now.date);
  const shifts: [string, string][] = sp
    ? sp.closed ? [] : sp.open_time && sp.close_time ? [[sp.open_time, sp.close_time]] : []
    : shiftsOf(hours.find((h) => h.day === now.day) ?? { open_time: null, close_time: null, open_time_2: null, close_time_2: null });
  const current = shifts.find(([a, b]) => now.time >= a && now.time < b);
  if (current) return { open: true, text: `פתוח עכשיו · עד ${current[1]}` };
  const next = shifts.find(([a]) => now.time < a);
  if (next) return { open: false, text: `סגור כרגע · נפתח היום ב־${next[0]}` };
  return { open: false, text: "סגור כרגע" };
}

/** Special dates from today up to 30 days ahead. */
export function upcomingSpecial(special: SpecialHour[], now = israelNow()) {
  const limit = new Date(now.date + "T00:00:00Z");
  limit.setUTCDate(limit.getUTCDate() + 30);
  const end = limit.toISOString().slice(0, 10);
  return special.filter((s) => s.date >= now.date && s.date <= end);
}

export function formatDateHe(iso: string) {
  const d = new Date(iso + "T12:00:00Z");
  return new Intl.DateTimeFormat("he-IL", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" }).format(d);
}
