import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import NavigateButton from "@/components/NavigateButton";
import PageHero from "@/components/PageHero";
import { getContactTopics, getSettings } from "@/lib/data";
import { tel, whatsapp } from "@/lib/links";

export const metadata: Metadata = { title: "צור קשר" };

export default async function ContactPage() {
  const [topics, s] = await Promise.all([getContactTopics(), getSettings()]);
  return (
    <>
      <PageHero title="צור קשר" intro="בחרו נושא, השאירו פרטים – והפנייה תגיע ישר לאיש הצוות המתאים." color="royal" />
      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.5fr_1fr]">
        <ContactForm topics={topics} />
        <aside className="space-y-4">
          <div className="rounded-[var(--radius-blob)] bg-white p-6 shadow">
            <h2 className="mb-3 text-2xl font-bold">פרטי התקשרות</h2>
            <ul className="space-y-3 text-lg">
              <li><a href={tel(s.phone)} className="flex items-center gap-3"><Phone className="text-grass" /><span dir="ltr">{s.phone}</span></a></li>
              <li><a href={`mailto:${s.email}`} className="flex items-center gap-3"><Mail className="text-sky" />{s.email}</a></li>
              <li className="flex items-start gap-3"><MapPin className="mt-1 shrink-0 text-magenta" />{s.address}</li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={whatsapp(s.whatsapp_number, s.whatsapp_default_message)} target="_blank" rel="noreferrer" className="btn bg-[#25D366] text-white">וואטסאפ</a>
              <NavigateButton address={s.address} lat={s.lat} lng={s.lng} parkingNote={s.parking_note} label="ניווט" />
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
