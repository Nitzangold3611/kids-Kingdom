import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import Faq from "@/components/Faq";
import PageHero from "@/components/PageHero";
import Pic from "@/components/Pic";
import RichText from "@/components/RichText";
import { getContactTopics, getPage } from "@/lib/data";

export const metadata: Metadata = { title: "צהרון" };

export default async function AfterschoolPage() {
  const [page, topics] = await Promise.all([getPage("afterschool"), getContactTopics()]);
  const topic = topics.find((t) => t.name.includes("צהרון")) ?? topics[0];
  return (
    <>
      <PageHero title={page.title} intro={page.intro} color="sky">
        <a href="#register" className="btn bg-white text-sky">להרשמה והתעניינות</a>
      </PageHero>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1.3fr_1fr]">
        <RichText text={page.body} />
        <Pic src={page.image_url} alt="ילדים בצהרון" color="blue" className="aspect-square w-full rounded-[var(--radius-blob)] shadow-lg" />
      </section>
      {page.faq.length > 0 && <Faq items={page.faq} />}
      <section id="register" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-6">
        <h2 className="mb-5 text-3xl font-bold">הרשמה והתעניינות</h2>
        <ContactForm topics={topics} defaultTopicId={topic?.id} lockTopic childAge submitLabel="שליחת התעניינות" />
      </section>
    </>
  );
}
