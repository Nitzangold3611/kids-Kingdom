import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getOpeningHours, getSettings, getSpecialHours } from "@/lib/data";
import { NAV, tel } from "@/lib/links";
import HoursTable from "./HoursTable";
import NavigateButton from "./NavigateButton";

export default async function Footer() {
  const [settings, hours, special] = await Promise.all([getSettings(), getOpeningHours(), getSpecialHours()]);
  return (
    <footer className="mt-20 bg-ink text-white">
      <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="-mt-px block h-10 w-full bg-cream" aria-hidden>
        <path d="M0,30 C240,70 480,-10 720,30 C960,70 1200,-10 1440,30 L1440,60 L0,60 Z" fill="var(--color-ink)" />
      </svg>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-10 pt-4 md:grid-cols-[1.4fr_1fr]">
        <HoursTable hours={hours} special={special} />
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 text-2xl font-bold text-sun">איך מגיעים</h2>
            <p className="mb-3 flex items-start gap-2"><MapPin className="mt-0.5 shrink-0 text-magenta" size={20} />{settings.address}</p>
            <NavigateButton address={settings.address} lat={settings.lat} lng={settings.lng} parkingNote={settings.parking_note} variant="light" />
          </div>
          <div className="space-y-2">
            <a href={tel(settings.phone)} className="flex items-center gap-2 hover:text-sun"><Phone size={18} className="text-lime" /> <span dir="ltr">{settings.phone}</span></a>
            <a href={`mailto:${settings.email}`} className="flex items-center gap-2 hover:text-sun"><Mail size={18} className="text-sky" /> {settings.email}</a>
            <div className="flex gap-3 pt-1">
              {settings.facebook_url && <a href={settings.facebook_url} className="underline hover:text-sun" target="_blank" rel="noreferrer">פייסבוק</a>}
              {settings.instagram_url && <a href={settings.instagram_url} className="underline hover:text-sun" target="_blank" rel="noreferrer">אינסטגרם</a>}
            </div>
          </div>
          <nav aria-label="קישורים בתחתית">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/80">
              {NAV.slice(1).map((n) => <li key={n.href}><Link href={n.href} className="hover:text-sun">{n.label}</Link></li>)}
              <li><Link href="/accessibility" className="hover:text-sun">הצהרת נגישות</Link></li>
              <li><Link href="/terms" className="hover:text-sun">תקנון ופרטיות</Link></li>
            </ul>
          </nav>
        </div>
      </div>
      <div className="rainbow-bar h-1.5" />
      <p className="py-3 text-center text-xs text-white/60">© {settings.business_name}</p>
    </footer>
  );
}
