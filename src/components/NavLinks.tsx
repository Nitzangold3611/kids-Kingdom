"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const COLORS = ["text-royal", "text-magenta", "text-cherry", "text-tangerine", "text-sky", "text-grass", "text-cocoa"];

export default function NavLinks({ items, vertical = false, onNavigate }: { items: { href: string; label: string }[]; vertical?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-1"}>
      {items.map((it, i) => {
        const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`block rounded-full px-4 py-2 font-display text-lg font-bold transition hover:bg-cream ${COLORS[i % COLORS.length]} ${active ? "bg-cream ring-2 ring-current" : ""}`}
            >
              {it.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
