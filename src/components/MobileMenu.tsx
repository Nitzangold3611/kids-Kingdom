"use client";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import NavLinks from "./NavLinks";

export default function MobileMenu({ items }: { items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="פתיחת תפריט"
        aria-expanded={open}
        className="grid h-12 w-12 place-items-center rounded-full bg-magenta text-white shadow"
      >
        <Menu />
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 bg-ink/40" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="תפריט"
            className="confetti absolute inset-y-0 right-0 w-72 bg-cream p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" onClick={() => setOpen(false)} aria-label="סגירת תפריט" className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-white shadow">
              <X />
            </button>
            <NavLinks items={items} vertical onNavigate={() => setOpen(false)} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
