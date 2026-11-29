"use client";
import { useEffect, useState } from "react";
import { DAY_NAMES, formatDateHe, formatShifts, israelNow, openStatus, upcomingSpecial } from "@/lib/hours";
import type { OpeningHour, SpecialHour } from "@/lib/types";

const DOTS = ["bg-magenta", "bg-cherry", "bg-tangerine", "bg-sun", "bg-lime", "bg-sky", "bg-gold"];

export default function HoursTable({ hours, special }: { hours: OpeningHour[]; special: SpecialHour[] }) {
  // computed after mount so server HTML and client agree
  const [now, setNow] = useState<ReturnType<typeof israelNow> | null>(null);
  useEffect(() => {
    const tick = () => setNow(israelNow());
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);

  const status = now ? openStatus(hours, special, now) : null;
  const upcoming = now ? upcomingSpecial(special, now) : [];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold text-sun">שעות פעילות</h2>
        {status && (
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold ${status.open ? "bg-grass text-white" : "bg-white/15 text-white"}`}
            role="status"
          >
            {status.text}
          </span>
        )}
      </div>
      <table className="w-full text-base">
        <caption className="sr-only">שעות פעילות לפי ימים</caption>
        <tbody>
          {[...hours].sort((a, b) => a.day - b.day).map((h) => {
            const today = now?.day === h.day;
            return (
              <tr key={h.id} className={`border-b border-white/10 ${today ? "bg-white/10 font-bold" : ""}`}>
                <th scope="row" className="py-2 pe-3 text-start font-medium">
                  <span className={`me-2 inline-block h-2.5 w-2.5 rounded-full ${DOTS[h.day]}`} aria-hidden />
                  יום {DAY_NAMES[h.day]}
                  {today && <span className="ms-2 rounded-full bg-sun px-2 text-xs text-ink">היום</span>}
                </th>
                <td className="py-2 tabular-nums" dir="ltr" style={{ textAlign: "right" }}>
                  {formatShifts(h)}
                </td>
                <td className="hidden py-2 ps-3 text-sm text-white/70 sm:table-cell">{h.note}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {hours.some((h) => h.note) && (
        <ul className="mt-2 space-y-1 text-sm text-white/70 sm:hidden">
          {hours.filter((h) => h.note).map((h) => (
            <li key={h.id}>יום {DAY_NAMES[h.day]}: {h.note}</li>
          ))}
        </ul>
      )}
      {upcoming.length > 0 && (
        <div className="mt-5 rounded-2xl bg-white/10 p-4">
          <h3 className="mb-2 font-bold text-sun">שעות מיוחדות בקרוב</h3>
          <ul className="space-y-1 text-sm">
            {upcoming.map((s) => (
              <li key={s.id} className="flex justify-between gap-3">
                <span>{formatDateHe(s.date)} · {s.label}</span>
                <span dir="ltr" className="tabular-nums">{s.closed ? "סגור" : `${s.open_time}–${s.close_time}`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
