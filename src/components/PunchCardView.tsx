"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useClientValue } from "@/lib/useClient";

export type CardView = { id: string; code: string; type_name: string; total: number; remaining: number; expires_at: string | null };

const DOT = ["bg-magenta", "bg-cherry", "bg-tangerine", "bg-sun", "bg-lime", "bg-grass", "bg-sky", "bg-royal", "bg-gold", "bg-cocoa"];

export default function PunchCardView({ card }: { card: CardView }) {
  const [qr, setQr] = useState("");
  const today = useClientValue(() => new Date().toISOString().slice(0, 10), "");
  const expired = Boolean(today && card.expires_at && card.expires_at < today);
  useEffect(() => {
    QRCode.toDataURL(card.code, { margin: 1, width: 220, color: { dark: "#2b2440" } }).then(setQr);
  }, [card.code]);
  const used = card.total - card.remaining;
  return (
    <div className="overflow-hidden rounded-[var(--radius-blob)] bg-white shadow-xl">
      <div className="rainbow-bar h-2" />
      <div className="p-6 text-center">
        <h3 className="text-xl font-bold">{card.type_name}</h3>
        <p className="mt-1 text-5xl font-bold text-magenta tabular-nums">{card.remaining}<span className="text-xl text-ink/60"> / {card.total}</span></p>
        <p className="text-ink/70">כניסות שנשארו</p>
        <div className="mx-auto mt-4 grid max-w-xs grid-cols-5 gap-2" aria-label={`נוצלו ${used} מתוך ${card.total}`}>
          {Array.from({ length: card.total }, (_, i) => (
            <span key={i} className={`aspect-square rounded-full border-2 border-dashed border-ink/20 ${i < used ? `${DOT[i % DOT.length]} border-solid border-transparent` : ""}`} aria-hidden>
              {i < used && <span className="grid h-full place-items-center text-xs font-bold text-white">✓</span>}
            </span>
          ))}
        </div>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`קוד QR לכרטיסייה ${card.code}`} width={180} height={180} className="mx-auto mt-5" />
        )}
        <p className="mt-1 font-mono text-2xl font-bold tracking-[0.3em]" dir="ltr">{card.code}</p>
        {card.expires_at && (
          <p className={`mt-2 text-sm ${expired ? "font-bold text-cherry" : "text-ink/60"}`}>
            {expired ? "פג תוקף ב־" : "בתוקף עד "}{card.expires_at.split("-").reverse().join("/")}
          </p>
        )}
      </div>
    </div>
  );
}
