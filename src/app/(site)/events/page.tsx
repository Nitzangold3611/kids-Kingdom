import type { Metadata } from "next";
import { Check, Clock, Users } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import PageHero from "@/components/PageHero";
import Pic from "@/components/Pic";
import { getContactTopics, getEventTypes } from "@/lib/data";

export const metadata: Metadata = { title: "אירועים וימי הולדת" };

const BORDER: Record<string, string> = { magenta: "border-magenta", blue: "border-sky", green: "border-grass", red: "border-cherry", yellow: "border-sun", orange: "border-tangerine" };

export default async function EventsPage() {
  const [types, topics] = await Promise.all([getEventTypes(), getContactTopics()]);
  const eventTopic = topics.find((t) => t.name.includes("אירוע")) ?? topics[0];
  return (
    <>
      <PageHero title="אירועים וימי הולדת" intro="חוגגים בממלכה! בחרו את סוג האירוע ונבנה יחד חגיגה שהילדים יזכרו." color="magenta">
        <a href="#book" className="btn bg-white text-magenta">לבדיקת תאריך</a>
      </PageHero>
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-2 lg:grid-cols-3">
        {types.map((e) => (
          <article key={e.id} className={`flex flex-col overflow-hidden rounded-[var(--radius-blob)] border-4 ${BORDER[e.color] ?? BORDER.magenta} bg-white shadow-lg`}>
            <Pic src={e.image_url} alt={e.name} color={e.color} className="aspect-[4/3] w-full" />
            <div className="flex flex-1 flex-col p-6">
              <h2 className="text-2xl font-bold">{e.name}</h2>
              <p className="mt-1 text-ink/80">{e.short_description}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
                {e.duration && <span className="flex items-center gap-1 rounded-full bg-cream px-3 py-1"><Clock size={14} />{e.duration}</span>}
                {e.kids && <span className="flex items-center gap-1 rounded-full bg-cream px-3 py-1"><Users size={14} />{e.kids}</span>}
              </div>
              {e.includes && (
                <ul className="mt-4 space-y-1.5">
                  {e.includes.split("\n").filter(Boolean).map((line) => (
                    <li key={line} className="flex gap-2"><Check className="mt-0.5 shrink-0 text-grass" size={18} />{line}</li>
                  ))}
                </ul>
              )}
              <div className="mt-auto pt-5">
                <p className="text-lg font-bold text-magenta">{e.price_from ? `החל מ־${e.price_from.toLocaleString("he-IL")} ₪` : "מחיר בהתאמה אישית"}</p>
              </div>
            </div>
          </article>
        ))}
      </section>
      <section id="book" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-6">
        <h2 className="mb-2 text-3xl font-bold">בקשה לאירוע</h2>
        <p className="mb-5 text-lg">ממלאים פרטים – ואנחנו חוזרים עם תאריכים פנויים והצעת מחיר.</p>
        <ContactForm topics={topics} defaultTopicId={eventTopic?.id} lockTopic eventTypes={types} submitLabel="שליחת בקשה לאירוע" />
      </section>
    </>
  );
}
