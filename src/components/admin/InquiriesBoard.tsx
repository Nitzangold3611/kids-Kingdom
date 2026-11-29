"use client";
import { Download, Phone } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { updateInquiry } from "@/app/admin/actions";
import { whatsapp } from "@/lib/links";
import { normalizeIlPhone } from "@/lib/phone";
import type { Inquiry } from "@/lib/types";

const STATUS: Record<Inquiry["status"], { label: string; cls: string }> = {
  new: { label: "חדשה", cls: "bg-magenta text-white" },
  in_progress: { label: "בטיפול", cls: "bg-sun text-ink" },
  closed: { label: "נסגרה", cls: "bg-ink/10 text-ink" },
};

export default function InquiriesBoard({ initial }: { initial: Inquiry[] }) {
  const [rows, setRows] = useState(initial);
  const [topic, setTopic] = useState("");
  const [status, setStatus] = useState<"" | Inquiry["status"]>("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const topics = useMemo(() => [...new Set(rows.map((r) => r.topic_name))], [rows]);
  const list = rows.filter((r) => (!topic || r.topic_name === topic) && (!status || r.status === status));

  const save = (r: Inquiry, st: Inquiry["status"], note: string) =>
    start(async () => {
      const res = await updateInquiry(r.id, st, note);
      setMsg(res.message ?? "");
      if (res.ok) setRows((x) => x.map((y) => (y.id === r.id ? { ...y, status: st, internal_note: note } : y)));
    });

  function exportCsv() {
    const cols: (keyof Inquiry)[] = ["created_at", "topic_name", "status", "name", "phone", "email", "event_type", "event_date", "kids_count", "child_age", "message", "internal_note"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + [cols.join(","), ...list.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "inquiries.csv";
    a.click();
  }

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">פניות</h1>
        <div className="flex flex-wrap gap-2">
          <select aria-label="סינון לפי נושא" className="field w-auto" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">כל הנושאים</option>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select aria-label="סינון לפי סטטוס" className="field w-auto" value={status} onChange={(e) => setStatus(e.target.value as Inquiry["status"] | "")}>
            <option value="">כל הסטטוסים</option>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={exportCsv} className="btn bg-white px-4 text-ink"><Download size={16} /> ייצוא לאקסל</button>
        </div>
      </div>
      {msg && <p role="status" className="text-sm font-semibold text-royal">{msg}</p>}
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id} className="rounded-2xl bg-white shadow-sm">
            <button className="flex w-full items-center gap-3 p-4 text-start" onClick={() => setOpenId(openId === r.id ? null : r.id)} aria-expanded={openId === r.id}>
              <span className={`rounded-full px-3 py-0.5 text-sm font-bold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{r.name} · {r.topic_name}</span>
                <span className="block truncate text-sm text-ink/60">{new Date(r.created_at).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" })} · {r.message || r.event_type || ""}</span>
              </span>
            </button>
            {openId === r.id && <Detail r={r} onSave={save} pending={pending} />}
          </li>
        ))}
        {list.length === 0 && <li className="text-ink/60">אין פניות להצגה.</li>}
      </ul>
    </div>
  );
}

function Detail({ r, onSave, pending }: { r: Inquiry; onSave: (r: Inquiry, s: Inquiry["status"], n: string) => void; pending: boolean }) {
  const [st, setSt] = useState(r.status);
  const [note, setNote] = useState(r.internal_note);
  const rowsInfo: [string, unknown][] = [
    ["טלפון", r.phone], ["מייל", r.email], ["סוג אירוע", r.event_type], ["תאריך מבוקש", r.event_date], ["מספר ילדים", r.kids_count], ["גיל", r.child_age],
  ];
  return (
    <div className="space-y-4 border-t p-4">
      <dl className="grid gap-2 sm:grid-cols-3">
        {rowsInfo.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs text-ink/60">{k}</dt><dd className="font-semibold">{String(v)}</dd></div>)}
      </dl>
      {r.message && <p className="whitespace-pre-wrap rounded-xl bg-cream p-3">{r.message}</p>}
      <div className="flex flex-wrap gap-2">
        <a href={`tel:${r.phone}`} className="btn bg-grass px-4 py-2 text-sm text-white"><Phone size={16} /> חיוג</a>
        <a href={whatsapp(normalizeIlPhone(r.phone), `היי ${r.name}, כאן ממלכת הילדים לגבי הפנייה שלך`)} target="_blank" rel="noreferrer" className="btn bg-[#25D366] px-4 py-2 text-sm text-white">וואטסאפ</a>
      </div>
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <select aria-label="סטטוס" className="field" value={st} onChange={(e) => setSt(e.target.value as Inquiry["status"])}>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <input aria-label="הערה פנימית" placeholder="הערה פנימית לצוות" className="field" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <button disabled={pending} onClick={() => onSave(r, st, note)} className="btn bg-magenta px-5 py-2 text-white">{pending ? "שומר..." : "עדכון"}</button>
    </div>
  );
}
