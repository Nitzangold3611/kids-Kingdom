"use client";
import { MapPin } from "lucide-react";
import { useState, useTransition } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";
import Msg, { type MsgState } from "./Msg";

const GROUPS: { title: string; fields: [keyof Settings, string, ("textarea" | "ltr")?][] }[] = [
  { title: "כללי", fields: [["business_name", "שם העסק"], ["tagline", "משפט פתיחה בדף הבית"], ["entry_price_note", "מחיר כניסה / הערה בדף הבית"], ["announcement", "הודעה מתחלפת בראש האתר (ריק = מוסתר)"]] },
  { title: "התקשרות", fields: [["phone", "טלפון", "ltr"], ["email", "מייל", "ltr"], ["whatsapp_number", "מספר וואטסאפ", "ltr"], ["whatsapp_default_message", "הודעת פתיחה בוואטסאפ"], ["facebook_url", "קישור לפייסבוק", "ltr"], ["instagram_url", "קישור לאינסטגרם", "ltr"]] },
];

export default function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState<MsgState>(null);
  const [geo, setGeo] = useState("");
  const [pending, start] = useTransition();
  const set = (k: keyof Settings, v: string) => setS((x) => ({ ...x, [k]: v }));

  async function locate() {
    setGeo("מחפש...");
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=il&q=${encodeURIComponent(s.address)}`);
      const [hit] = await r.json();
      if (!hit) return setGeo("לא נמצאה הכתובת. אפשר להזין קואורדינטות ידנית.");
      setS((x) => ({ ...x, lat: Number(hit.lat), lng: Number(hit.lon) }));
      setGeo(`נמצא: ${hit.display_name}`);
    } catch {
      setGeo("החיפוש נכשל");
    }
  }

  const d = 0.004;
  const map = `https://www.openstreetmap.org/export/embed.html?bbox=${s.lng - d},${s.lat - d},${s.lng + d},${s.lat + d}&layer=mapnik&marker=${s.lat},${s.lng}`;

  return (
    <div className="max-w-4xl space-y-8">
      <section className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="text-2xl font-bold">כתובת וניווט</h2>
        <p className="text-ink/70">הכתובת והנקודה על המפה משמשות את חלון הניווט (Waze / Google Maps) בכל האתר.</p>
        <div>
          <label className="label" htmlFor="address">כתובת</label>
          <div className="flex gap-2">
            <input id="address" className="field" value={s.address} onChange={(e) => set("address", e.target.value)} />
            <button type="button" onClick={locate} className="btn shrink-0 bg-sky px-4 text-white"><MapPin size={18} /> איתור במפה</button>
          </div>
          {geo && <p className="mt-1 text-sm text-ink/70">{geo}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="lat">קו רוחב (lat)</label><input id="lat" dir="ltr" className="field" value={s.lat} onChange={(e) => set("lat", e.target.value)} /></div>
          <div><label className="label" htmlFor="lng">קו אורך (lng)</label><input id="lng" dir="ltr" className="field" value={s.lng} onChange={(e) => set("lng", e.target.value)} /></div>
        </div>
        <div><label className="label" htmlFor="parking">הערת חניה</label><input id="parking" className="field" value={s.parking_note} onChange={(e) => set("parking_note", e.target.value)} /></div>
        {Number.isFinite(Number(s.lat)) && <iframe title="תצוגה מקדימה של המיקום" src={map} className="h-56 w-full rounded-xl border-0" />}
      </section>
      {GROUPS.map((g) => (
        <section key={g.title} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-bold">{g.title}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {g.fields.map(([k, label, kind]) => (
              <div key={k}>
                <label className="label" htmlFor={k}>{label}</label>
                <input id={k} dir={kind === "ltr" ? "ltr" : undefined} className="field" value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value)} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <Msg msg={msg} />
      <button className="btn bg-magenta text-white" disabled={pending} onClick={() => start(async () => { const r = await saveSettings(s); setMsg({ ok: r.ok, text: r.message ?? "נשמר" }); })}>
        {pending ? "שומר..." : "שמירה"}
      </button>
    </div>
  );
}
