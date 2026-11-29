import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import Pic from "@/components/Pic";
import { getMenu } from "@/lib/data";

export const metadata: Metadata = { title: "קפיטריה ותפריט" };

const CAT_COLORS = ["bg-tangerine", "bg-sky", "bg-magenta", "bg-grass", "bg-cherry", "bg-gold", "bg-royal"];
const PIC_COLORS = ["orange", "blue", "magenta", "green", "red", "yellow"];

export default async function CafeteriaPage() {
  const { categories, items } = await getMenu();
  const cats = categories.filter((c) => items.some((i) => i.category_id === c.id));
  return (
    <>
      <PageHero title="הקפיטריה" intro="קפה טוב להורים, פינוקים לילדים. ההזמנה והתשלום בדלפק." color="tangerine" />
      <nav aria-label="קטגוריות בתפריט" className="sticky top-[76px] z-30 bg-cream/95 py-3 backdrop-blur md:top-[84px]">
        <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4">
          {cats.map((c, i) => (
            <li key={c.id}>
              <a href={`#cat-${c.id}`} className={`block whitespace-nowrap rounded-full ${CAT_COLORS[i % CAT_COLORS.length]} px-4 py-2 font-bold text-white`}>{c.name}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
        {cats.map((c, ci) => (
          <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-40" aria-labelledby={`h-${c.id}`}>
            <h2 id={`h-${c.id}`} className="mb-5 flex items-center gap-3 text-3xl font-bold">
              <span className={`h-4 w-4 rounded-full ${CAT_COLORS[ci % CAT_COLORS.length]}`} aria-hidden />{c.name}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.filter((i) => i.category_id === c.id).map((item) => (
                <article key={item.id} className={`flex gap-4 rounded-3xl bg-white p-3 shadow ${item.available ? "" : "opacity-60"}`}>
                  <Pic src={item.image_url} alt={item.name} color={PIC_COLORS[ci % PIC_COLORS.length]} className="h-24 w-24 shrink-0 rounded-2xl" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold">{item.name}</h3>
                      <span className="shrink-0 rounded-full bg-sun px-3 py-0.5 font-bold tabular-nums">{item.price} ₪</span>
                    </div>
                    {item.description && <p className="text-sm text-ink/70">{item.description}</p>}
                    <div className="mt-auto flex flex-wrap gap-1 pt-2">
                      {!item.available && <span className="rounded-full bg-cherry px-2 text-xs font-bold text-white">אזל היום</span>}
                      {item.tags.map((t) => <span key={t} className="rounded-full bg-lime/25 px-2 text-xs font-semibold text-royal">{t}</span>)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        <p className="text-center text-sm text-ink/60">המחירים כוללים מע״מ. ייתכנו שינויים בתפריט.</p>
      </div>
    </>
  );
}
