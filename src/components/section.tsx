export function Eyebrow({ children, tone = "dark" }: { children: React.ReactNode; tone?: "dark" | "light" }) {
  return (
    <p
      className={`mb-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wide ${
        tone === "light" ? "text-gold" : "text-sienna"
      }`}
    >
      <span className={`h-px w-8 ${tone === "light" ? "bg-gold/60" : "bg-sienna/50"}`} />
      {children}
    </p>
  );
}

export function PageHero({ eyebrow, title, lead }: { eyebrow: string; title: React.ReactNode; lead?: string }) {
  return (
    <section className="relative -mt-[calc(4.5rem+env(safe-area-inset-top))] overflow-hidden border-b border-brand/10 bg-parchment pt-[calc(4.5rem+env(safe-area-inset-top))]">
      <svg
        aria-hidden
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-clay/25"
        fill="none"
      >
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M0 ${120 + i * 20} C 300 ${70 + i * 20}, 700 ${190 + i * 18}, 1200 ${110 + i * 20}`} stroke="currentColor" />
        ))}
      </svg>
      <div className="container-site relative py-12 sm:py-16">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="max-w-3xl font-display text-4xl leading-[1.3] font-bold text-ink sm:text-5xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg leading-8 text-ink/65">{lead}</p>}
      </div>
    </section>
  );
}
