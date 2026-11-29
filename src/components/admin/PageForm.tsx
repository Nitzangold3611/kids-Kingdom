"use client";
import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { savePage } from "@/app/admin/actions";
import type { ContentPage } from "@/lib/types";
import ImageField from "./ImageField";
import Msg, { type MsgState } from "./Msg";

export default function PageForm({ initial, label }: { initial: ContentPage; label: string }) {
  const [p, setP] = useState(initial);
  const [msg, setMsg] = useState<MsgState>(null);
  const [pending, start] = useTransition();
  const id = (k: string) => `${p.slug}-${k}`;
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-2xl font-bold">{label}</h2>
      <div><label className="label" htmlFor={id("title")}>כותרת</label><input id={id("title")} className="field" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} /></div>
      <div><label className="label" htmlFor={id("intro")}>פתיח</label><textarea id={id("intro")} rows={2} className="field" value={p.intro} onChange={(e) => setP({ ...p, intro: e.target.value })} /></div>
      <div>
        <label className="label" htmlFor={id("body")}>תוכן</label>
        <textarea id={id("body")} rows={12} className="field" value={p.body} onChange={(e) => setP({ ...p, body: e.target.value })} />
        <p className="mt-1 text-xs text-ink/60">כותרת: שורה שמתחילה ב־״## ״ · רשימה: שורות שמתחילות ב־״- ״ · שורה ריקה = פסקה חדשה</p>
      </div>
      <div><span className="label">תמונה</span><ImageField id={id("img")} value={p.image_url} onChange={(v) => setP({ ...p, image_url: v })} /></div>
      <div className="space-y-3">
        <span className="label">שאלות נפוצות</span>
        {p.faq.map((f, i) => (
          <div key={i} className="grid gap-2 rounded-xl bg-cream p-3 sm:grid-cols-[1fr_2fr_auto]">
            <input aria-label="שאלה" placeholder="שאלה" className="field" value={f.q} onChange={(e) => setP({ ...p, faq: p.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} />
            <input aria-label="תשובה" placeholder="תשובה" className="field" value={f.a} onChange={(e) => setP({ ...p, faq: p.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} />
            <button type="button" aria-label="מחיקת שאלה" onClick={() => setP({ ...p, faq: p.faq.filter((_, j) => j !== i) })} className="grid h-11 w-11 place-items-center rounded-full bg-cherry/10 text-cherry"><Trash2 size={18} /></button>
          </div>
        ))}
        <button type="button" onClick={() => setP({ ...p, faq: [...p.faq, { q: "", a: "" }] })} className="flex items-center gap-1 font-semibold text-grass"><Plus size={18} /> הוספת שאלה</button>
      </div>
      <Msg msg={msg} />
      <button className="btn bg-magenta text-white" disabled={pending} onClick={() => start(async () => { const r = await savePage(p); setMsg({ ok: r.ok, text: r.message ?? "נשמר" }); })}>
        {pending ? "שומר..." : "שמירה"}
      </button>
    </section>
  );
}
