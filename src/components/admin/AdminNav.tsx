"use client";
import { CalendarHeart, Clock, Coffee, FileText, Inbox, LayoutDashboard, LogOut, Settings, Tags, Ticket, ScanLine, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/admin/actions";

const ITEMS = [
  { href: "/admin", label: "ראשי", icon: LayoutDashboard, staff: true },
  { href: "/admin/cashier", label: "קופה – ניקוב", icon: ScanLine, staff: true },
  { href: "/admin/inquiries", label: "פניות", icon: Inbox, staff: true },
  { href: "/admin/topics", label: "נושאי פנייה", icon: Tags },
  { href: "/admin/events", label: "אירועים", icon: CalendarHeart },
  { href: "/admin/menu", label: "תפריט קפיטריה", icon: Coffee },
  { href: "/admin/pages", label: "צהרון ואודות", icon: FileText },
  { href: "/admin/hours", label: "שעות פעילות", icon: Clock },
  { href: "/admin/punch-cards", label: "כרטיסיות", icon: Ticket },
  { href: "/admin/settings", label: "פרטי העסק וניווט", icon: Settings },
];

export default function AdminNav({ role, name, demo }: { role: "admin" | "cashier"; name: string; demo: boolean }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => role === "admin" || i.staff);
  return (
    <aside className="bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
      <div className="rainbow-bar h-1.5" />
      <div className="flex items-center justify-between gap-2 p-4 lg:block">
        <Link href="/admin" className="block rounded-2xl bg-white p-2">
          <Image src="/logo-transparent.png" alt="ממלכת הילדים – ניהול" width={719} height={267} className="h-10 w-auto lg:h-auto lg:w-full" />
        </Link>
        <p className="text-sm text-white/70 lg:mt-3">{name}{!demo && ` · ${role === "admin" ? "מנהל" : "קופה"}`}</p>
      </div>
      <nav className="overflow-x-auto px-2 pb-3 lg:overflow-visible">
        <ul className="flex gap-1 lg:flex-col">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? path === href : path.startsWith(href);
            return (
              <li key={href}>
                <Link href={href} className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 ${active ? "bg-magenta font-bold" : "hover:bg-white/10"}`}>
                  <Icon size={18} /> {label}
                </Link>
              </li>
            );
          })}
          <li><a href="/" target="_blank" className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 hover:bg-white/10"><ExternalLink size={18} /> לאתר</a></li>
          {!demo && (
            <li>
              <form action={signOut}><button className="flex w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 hover:bg-white/10"><LogOut size={18} /> יציאה</button></form>
            </li>
          )}
        </ul>
      </nav>
    </aside>
  );
}
