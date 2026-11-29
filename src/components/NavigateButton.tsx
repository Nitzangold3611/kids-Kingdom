"use client";
import { Navigation, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { gmaps, waze } from "@/lib/links";

type Props = { address: string; lat: number; lng: number; parkingNote?: string; variant?: "light" | "solid"; label?: string };

export default function NavigateButton({ address, lat, lng, parkingNote, variant = "solid", label = "איך מגיעים?" }: Props) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const d = 0.004;
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`btn ${variant === "light" ? "bg-white text-ink" : "bg-sky text-white"}`}
      >
        <Navigation size={18} /> {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nav-title"
            className="w-full max-w-md overflow-hidden rounded-[var(--radius-blob)] bg-white text-ink shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-sky px-5 py-3 text-white">
              <h2 id="nav-title" className="text-xl font-bold">ניווט אלינו</h2>
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="סגירה" className="grid h-10 w-10 place-items-center rounded-full bg-white/20">
                <X />
              </button>
            </div>
            <iframe title={`מפה: ${address}`} src={embed} className="h-56 w-full border-0" loading="lazy" />
            <div className="space-y-3 p-5">
              <p className="text-lg font-bold">{address}</p>
              {parkingNote && <p className="text-sm text-ink/70">{parkingNote}</p>}
              <div className="grid grid-cols-2 gap-3">
                <a href={waze(lat, lng)} target="_blank" rel="noreferrer" className="btn bg-[#33ccff] text-ink">Waze</a>
                <a href={gmaps(lat, lng)} target="_blank" rel="noreferrer" className="btn bg-grass text-white">Google Maps</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
