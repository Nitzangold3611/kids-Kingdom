"use client";
import { useState, useTransition } from "react";
import { saveHours } from "@/app/admin/actions";
import { DAY_NAMES } from "@/lib/hours";
import type { OpeningHour } from "@/lib/types";
import Msg, { type MsgState } from "./Msg";

const COLS = [
  ["open_time", "פתיחה"], ["close_time", "סגירה"], ["open_time_2", "פתיחה 2"], ["close_time_2", "סגירה 2"],
] as const;

export default function HoursForm({ initial }: { initial: OpeningHour[] }) {
  const [hours, setHours] = useState(() => [...initial].sort((a, b) => a.day - b.day));
  const [msg, setMsg] = useState<MsgState>(null);
  const [pending, start] = useTransition();
  const set = (day: number, k: keyof OpeningHour, v: string) =>
    setHours((h) => h.map((x) => (x.day === day ? { ...x, [k]: v || null } : x)));

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">שעות פעילות קבועות</h2>
      <p className="text-ink/70">יום בלי שעות יוצג כ״סגור״. משמרת שנייה – למשל בוקר ואחה״צ – אופציונלית.</p>
      <div className="overflow-x-auto rounded-2xl bg-white p-4 shadow-sm">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="text-start text-sm text-ink/60">
              <th className="p-2 text-start">יום</th>
              {COLS.map(([, l]) => <th key={l} className="p-2 text-start">{l}</th>)}
              <th className="p-2 text-start">הערה</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => (
              <tr key={h.day} className="border-t">
                <th scope="row" className="p-2 text-start">{DAY_NAMES[h.day]}</th>
                {COLS.map(([k, l]) => (
                  <td key={k} className="p-1">
                    <input type="time" aria-label={`${DAY_NAMES[h.day]} ${l}`} className="field px-2 py-1.5" value={h[k] ?? ""} onChange={(e) => set(h.day, k, e.target.value)} />
                  </td>
                ))}
                <td className="p-1"><input aria-label={`${DAY_NAMES[h.day]} הערה`} className="field px-2 py-1.5" value={h.note} onChange={(e) => set(h.day, "note", e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Msg msg={msg} />
      <button className="btn bg-magenta text-white" disabled={pending} onClick={() => start(async () => { const r = await saveHours(hours); setMsg({ ok: r.ok, text: r.message ?? "נשמר" }); })}>
        {pending ? "שומר..." : "שמירת שעות"}
      </button>
    </section>
  );
}
