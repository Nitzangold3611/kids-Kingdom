const BG: Record<string, string> = {
  magenta: "bg-magenta", sky: "bg-sky", grass: "bg-grass", tangerine: "bg-tangerine", royal: "bg-royal", cherry: "bg-cherry",
};
export default function PageHero({ title, intro, color = "magenta", children }: { title: string; intro?: string; color?: string; children?: React.ReactNode }) {
  return (
    <section className={`relative overflow-hidden ${BG[color] ?? BG.magenta} text-white`}>
      <div className="confetti absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h1 className="text-4xl font-bold md:text-5xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-lg md:text-xl">{intro}</p>}
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
      </div>
      <svg viewBox="0 0 1440 50" preserveAspectRatio="none" className="relative block h-8 w-full" aria-hidden>
        <path d="M0,25 C240,55 480,-5 720,25 C960,55 1200,-5 1440,25 L1440,50 L0,50 Z" fill="var(--color-cream)" />
      </svg>
    </section>
  );
}
