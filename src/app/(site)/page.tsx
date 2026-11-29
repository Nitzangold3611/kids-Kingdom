import Image from "next/image";
import Link from "next/link";
import { Cake, Coffee, Crown, ShieldCheck, Sparkles, Ticket, Users } from "lucide-react";
import NavigateButton from "@/components/NavigateButton";
import { getSettings } from "@/lib/data";
import { whatsapp } from "@/lib/links";

const SERVICES = [
  { href: "/events", title: "ימי הולדת ואירועים", text: "חגיגה מלכותית עם מנחה, כתר והפתעות", icon: Cake, bg: "bg-magenta" },
  { href: "/afterschool", title: "צהרון", text: "ארוחה חמה, שיעורים ומשחק עד אחה״צ", icon: Users, bg: "bg-sky" },
  { href: "/cafeteria", title: "קפיטריה", text: "קפה טוב להורים ופינוקים לילדים", icon: Coffee, bg: "bg-tangerine" },
  { href: "/punch-card", title: "כרטיסייה דיגיטלית", text: "כל הכניסות שלכם בטלפון", icon: Ticket, bg: "bg-grass" },
];

const WHY = [
  { icon: ShieldCheck, title: "בטוח ונקי", text: "מתקנים בבדיקה תקופתית וניקיון יומי" },
  { icon: Sparkles, title: "צבעוני ושמח", text: "מתחמי משחק לכל גיל" },
  { icon: Crown, title: "כל ילד הוא מלך", text: "צוות חם שמכיר את הילדים" },
];

export default async function Home() {
  const s = await getSettings();
  return (
    <>
      <section className="confetti relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-3 inline-block rounded-full bg-sun px-4 py-1 font-bold text-ink">משחקייה · אירועים · צהרון</p>
            <h1 className="text-4xl font-bold leading-tight md:text-6xl">
              ברוכים הבאים ל<span className="text-magenta">ממלכה</span>
              <br />
              של <span className="text-grass">הילדים</span>
            </h1>
            <p className="mt-4 max-w-md text-lg md:text-xl">{s.tagline}</p>
            {s.entry_price_note && <p className="mt-3 font-semibold text-royal">{s.entry_price_note}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={whatsapp(s.whatsapp_number, s.whatsapp_default_message)} target="_blank" rel="noreferrer" className="btn bg-[#25D366] text-white">דברו איתנו בוואטסאפ</a>
              <NavigateButton address={s.address} lat={s.lat} lng={s.lng} parkingNote={s.parking_note} />
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rotate-3 rounded-[3rem] bg-sun/60" aria-hidden />
            <div className="relative rounded-[3rem] bg-white p-6 shadow-xl">
              <Image src="/logo-transparent.png" alt="" width={719} height={267} className="float w-full" priority />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10" aria-labelledby="services">
        <h2 id="services" className="mb-6 text-center text-3xl font-bold md:text-4xl">מה מחכה לכם אצלנו</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map(({ href, title, text, icon: Icon, bg }) => (
            <Link key={href} href={href} className={`group rounded-[var(--radius-blob)] ${bg} p-6 text-white shadow-lg transition hover:-translate-y-1 hover:rotate-1`}>
              <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/25"><Icon size={30} /></span>
              <h3 className="text-2xl font-bold">{title}</h3>
              <p className="mt-1 text-white/90">{text}</p>
              <span className="mt-4 inline-block font-bold underline-offset-4 group-hover:underline">לפרטים ←</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-5 rounded-[var(--radius-blob)] bg-white p-8 shadow md:grid-cols-3">
          {WHY.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="flex items-start gap-4">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${["bg-cherry", "bg-sun", "bg-gold"][i]} text-white`}><Icon /></span>
              <div>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="text-ink/75">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 text-center">
        <h2 className="text-3xl font-bold">חוגגים יום הולדת?</h2>
        <p className="mx-auto mt-2 max-w-xl text-lg">ספרו לנו מתי ובן/בת כמה – ונחזור אליכם עם הצעה.</p>
        <Link href="/events#book" className="btn mt-5 bg-magenta text-lg text-white">לבדיקת תאריך פנוי</Link>
      </section>
    </>
  );
}
