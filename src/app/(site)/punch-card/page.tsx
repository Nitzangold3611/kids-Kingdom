import type { Metadata } from "next";
import { QrCode, Smartphone, Ticket } from "lucide-react";
import MyPunchCard from "@/components/MyPunchCard";
import PageHero from "@/components/PageHero";
import { getPunchCardTypes } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "כרטיסייה דיגיטלית" };

const STEPS = [
  { icon: Ticket, title: "קונים בקופה", text: "בוחרים כרטיסייה ומשלמים בדלפק" },
  { icon: Smartphone, title: "נכנסים עם הטלפון", text: "מקבלים קוד ב־SMS – בלי סיסמה" },
  { icon: QrCode, title: "מציגים קוד בכניסה", text: "הצוות מנקב ואתם רואים כמה נשאר" },
];

export default async function PunchCardPage() {
  const types = await getPunchCardTypes();
  return (
    <>
      <PageHero title="הכרטיסייה הדיגיטלית" intro="בלי כרטיס נייר שהולך לאיבוד – כל הכניסות שלכם בטלפון." color="grass" />
      <section className="mx-auto max-w-6xl px-4 py-10">
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex items-start gap-4 rounded-3xl bg-white p-5 shadow">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${["bg-magenta", "bg-sky", "bg-tangerine"][i]} text-white`}><Icon /></span>
              <div><h2 className="text-xl font-bold">{i + 1}. {title}</h2><p className="text-ink/75">{text}</p></div>
            </li>
          ))}
        </ol>
        {types.length > 0 && (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {types.map((t) => (
              <div key={t.id} className="rounded-[var(--radius-blob)] border-4 border-dashed border-grass bg-white p-6 text-center">
                <h3 className="text-2xl font-bold">{t.name}</h3>
                <p className="my-2 text-4xl font-bold text-magenta">{t.price.toLocaleString("he-IL")} ₪</p>
                <p className="text-ink/70">{t.entries} כניסות · תוקף {t.valid_months} חודשים</p>
              </div>
            ))}
          </div>
        )}
      </section>
      <section id="my-card" className="mx-auto max-w-md scroll-mt-24 px-4 py-6">
        <h2 className="mb-4 text-center text-3xl font-bold">הכרטיסייה שלי</h2>
        <MyPunchCard demo={!isSupabaseConfigured} />
      </section>
    </>
  );
}
