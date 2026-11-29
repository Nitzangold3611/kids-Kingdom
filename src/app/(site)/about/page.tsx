import type { Metadata } from "next";
import Link from "next/link";
import Faq from "@/components/Faq";
import PageHero from "@/components/PageHero";
import Pic from "@/components/Pic";
import RichText from "@/components/RichText";
import { getPage } from "@/lib/data";

export const metadata: Metadata = { title: "אודותינו" };

export default async function AboutPage() {
  const page = await getPage("about");
  return (
    <>
      <PageHero title={page.title} intro={page.intro} color="grass" />
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1.3fr_1fr]">
        <RichText text={page.body} />
        <Pic src={page.image_url} alt="המשחקייה" color="green" className="aspect-square w-full rounded-[var(--radius-blob)] shadow-lg" />
      </section>
      {page.faq.length > 0 && <Faq items={page.faq} />}
      <div className="text-center">
        <Link href="/contact" className="btn bg-grass text-lg text-white">צרו איתנו קשר</Link>
      </div>
    </>
  );
}
