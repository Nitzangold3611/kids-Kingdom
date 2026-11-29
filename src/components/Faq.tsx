export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-8" aria-labelledby="faq">
      <h2 id="faq" className="mb-4 text-3xl font-bold">שאלות נפוצות</h2>
      <div className="space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-2xl bg-white p-5 shadow">
            <summary className="cursor-pointer list-none text-lg font-bold marker:hidden">
              <span className="me-2 inline-block text-magenta transition group-open:rotate-45">+</span>{f.q}
            </summary>
            <p className="mt-2 text-ink/80">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
