import Link from "next/link";
import { CalendarHeart, Coffee, Inbox, ScanLine } from "lucide-react";
import { newInquiryCount } from "@/lib/adminData";

export default async function Dashboard() {
  const count = await newInquiryCount();
  const cards = [
    { href: "/admin/inquiries", label: "פניות חדשות", value: String(count), icon: Inbox, bg: "bg-magenta" },
    { href: "/admin/cashier", label: "ניקוב כרטיסייה", value: "קופה", icon: ScanLine, bg: "bg-grass" },
    { href: "/admin/menu", label: "עדכון תפריט", value: "קפיטריה", icon: Coffee, bg: "bg-tangerine" },
    { href: "/admin/events", label: "סוגי אירועים", value: "אירועים", icon: CalendarHeart, bg: "bg-sky" },
  ];
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">שלום! מה עושים היום?</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ href, label, value, icon: Icon, bg }) => (
          <Link key={href} href={href} className={`rounded-3xl ${bg} p-6 text-white shadow transition hover:-translate-y-1`}>
            <Icon size={28} />
            <p className="mt-3 text-3xl font-bold">{value}</p>
            <p className="text-white/90">{label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
