"use client";
import { useState, useTransition } from "react";
import { issueCard } from "@/app/admin/actions";
import type { PunchCardType } from "@/lib/types";
import Msg, { type MsgState } from "./Msg";

export default function IssueCard({ types }: { types: PunchCardType[] }) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const [msg, setMsg] = useState<MsgState>(null);
  const [pending, start] = useTransition();
  return (
    <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-2xl font-bold">הנפקת כרטיסייה חדשה</h2>
      <p className="text-sm text-ink/70">אחרי התשלום בקופה. הלקוח ייכנס לעמוד &quot;הכרטיסייה שלי&quot; עם המספר הזה.</p>
      <div><label className="label" htmlFor="ic-phone">נייד הלקוח *</label><input id="ic-phone" type="tel" dir="ltr" className="field text-right" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
      <div><label className="label" htmlFor="ic-name">שם</label><input id="ic-name" className="field" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div>
        <label className="label" htmlFor="ic-type">סוג כרטיסייה</label>
        <select id="ic-type" className="field" value={typeId} onChange={(e) => setTypeId(e.target.value)}>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name} – {t.price} ₪</option>)}
        </select>
      </div>
      <Msg msg={msg} />
      <button disabled={pending || !typeId} className="btn bg-grass text-white" onClick={() => start(async () => {
        const r = await issueCard(phone, name, typeId);
        const code = (r.ok && (r.data as { code?: string } | undefined)?.code) || "";
        setMsg({ ok: r.ok, text: r.ok ? `${r.message} · קוד ${code}` : r.message });
        if (r.ok) { setPhone(""); setName(""); }
      })}>{pending ? "מנפיק..." : "הנפקה"}</button>
    </section>
  );
}
