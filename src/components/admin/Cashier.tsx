"use client";
import { Camera, Search, Undo2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { findCards, punch, undoPunch } from "@/app/admin/actions";
import { displayPhone } from "@/lib/phone";
import { useClientValue } from "@/lib/useClient";
import Msg, { type MsgState } from "./Msg";

type Punch = { id: string; qty: number; created_at: string; undone: boolean };
type Card = { id: string; code: string; type_name: string; total: number; remaining: number; expires_at: string | null; customers: { name: string; phone: string } | null; punches: Punch[] };

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export default function Cashier() {
  const [q, setQ] = useState("");
  const [cards, setCards] = useState<Card[] | null>(null);
  const [msg, setMsg] = useState<MsgState>(null);
  const [scanning, setScanning] = useState(false);
  const canScan = useClientValue(() => "BarcodeDetector" in window, false);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [pending, start] = useTransition();
  const video = useRef<HTMLVideoElement>(null);

  const search = (query = q) =>
    start(async () => {
      setMsg(null);
      const r = await findCards(query);
      if (!r.ok) return setMsg({ ok: false, text: r.message });
      const list = r.data as Card[];
      setCards(list);
      setFetchedAt(Date.now());
      if (!list.length) setMsg({ ok: false, text: "לא נמצאה כרטיסייה" });
    });

  const refresh = () => search();

  const doPunch = (card: Card, qty: number) =>
    start(async () => {
      const r = await punch(card.id, qty);
      setMsg({ ok: r.ok, text: r.message ?? "" });
      if (r.ok) refresh();
    });

  const doUndo = (p: Punch) =>
    start(async () => {
      const r = await undoPunch(p.id);
      setMsg({ ok: r.ok, text: r.message ?? "" });
      if (r.ok) refresh();
    });

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const Ctor = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector;
        const det = new Ctor({ formats: ["qr_code"] });
        while (!stop) {
          const [hit] = await det.detect(video.current!);
          if (hit?.rawValue) {
            setQ(hit.rawValue);
            setScanning(false);
            search(hit.rawValue);
            break;
          }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch {
        setMsg({ ok: false, text: "אין גישה למצלמה" });
        setScanning(false);
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">קופה – ניקוב כרטיסייה</h1>
      <form onSubmit={(e) => { e.preventDefault(); search(); }} className="flex gap-2">
        <label htmlFor="cq" className="sr-only">טלפון או קוד כרטיסייה</label>
        <input id="cq" dir="ltr" className="field text-right text-lg" placeholder="טלפון או קוד" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn shrink-0 bg-magenta px-4 text-white" disabled={pending}><Search size={18} /> חיפוש</button>
        {canScan && <button type="button" onClick={() => setScanning((s) => !s)} className="btn shrink-0 bg-sky px-4 text-white" aria-label="סריקת QR"><Camera size={18} /></button>}
      </form>
      {scanning && <video ref={video} className="w-full max-w-sm rounded-2xl bg-ink" muted playsInline />}
      <Msg msg={msg} />
      {cards?.map((c) => {
        const recent = c.punches.filter((p) => !p.undone).sort((a, b) => b.created_at.localeCompare(a.created_at));
        const last = recent[0];
        const canUndo = last && fetchedAt - new Date(last.created_at).getTime() < 15 * 60 * 1000;
        return (
          <article key={c.id} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xl font-bold">{c.customers?.name || "לקוח"} · <span dir="ltr">{c.customers ? displayPhone(c.customers.phone) : ""}</span></p>
                <p className="text-sm text-ink/60">{c.type_name} · קוד <span className="font-mono" dir="ltr">{c.code}</span>{c.expires_at && ` · בתוקף עד ${c.expires_at.split("-").reverse().join("/")}`}</p>
              </div>
              <p className="text-4xl font-bold text-magenta tabular-nums">{c.remaining}<span className="text-lg text-ink/50">/{c.total}</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3].map((n) => (
                <button key={n} disabled={pending || c.remaining < n} onClick={() => doPunch(c, n)} className="btn bg-grass text-lg text-white disabled:opacity-40">
                  ניקוב {n === 1 ? "כניסה" : `${n} כניסות`}
                </button>
              ))}
            </div>
            {canUndo && (
              <button onClick={() => doUndo(last)} disabled={pending} className="flex items-center gap-1 text-sm font-semibold text-cherry">
                <Undo2 size={16} /> ביטול הניקוב האחרון ({last.qty})
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}
