import Link from "next/link";
import { MapPin, Wallet } from "lucide-react";
import { developer, membershipFee, whatsappLink } from "@/content/site";
import { getDict, href, quote, type Locale } from "@/i18n";
import { BrandLink, DuneLines } from "./brand";
import { ContactList } from "./contact-list";
import { InstallCard } from "./pwa";

export function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const year = new Date().getFullYear();
  // الإعلانات موجودة في الصفحة الرئيسية، فلا حاجة لتكرارها هنا
  const links = [
    { href: "/", label: t.nav.home },
    { href: "/leaders", label: t.nav.leaders },
    { href: "/join", label: t.nav.join },
    { href: "/privacy", label: t.nav.privacy },
  ];

  return (
    <footer className="grain relative overflow-hidden bg-night text-white">
      <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full text-clay/30" />
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl" />

      <div className="container-site relative grid gap-8 py-12 lg:grid-cols-[1.25fr_1fr_1fr] lg:gap-10 lg:py-14">
        {/* الهوية والروابط */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-start">
          <BrandLink tone="light" t={t} home={href(lang, "/")} />
          <p className="mt-4 max-w-sm text-sm leading-7 text-white/85">{t.club.description}</p>
          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-white/75">
            <MapPin className="size-3.5 text-gold" />
            {t.club.faculty} · {t.club.university}
          </p>

          <nav aria-label={t.footer.siteLinks} className="mt-6">
            <ul className="flex flex-wrap justify-center gap-2 lg:justify-start">
              {links.map((n) => (
                <li key={n.href}>
                  <Link
                    href={href(lang, n.href)}
                    className="block rounded-full bg-paper/[0.06] px-4 py-2 text-sm font-semibold text-white ring-1 ring-cream/10 transition hover:bg-cream/10 hover:text-gold active:scale-[0.97]"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* فريق الانتساب */}
        <section aria-labelledby="ft-team">
          <FooterTitle id="ft-team">{t.footer.team}</FooterTitle>
          <ContactList tone="dark" labels={t.contacts} />
        </section>

        {/* الرسوم والتطبيق */}
        <div className="space-y-4">
          <section aria-labelledby="ft-fee" className="rounded-3xl bg-paper/[0.05] p-4 ring-1 ring-cream/10">
            <FooterTitle id="ft-fee" icon={<Wallet className="size-4" />}>
              {t.footer.fee}
            </FooterTitle>
            <ul className="divide-y divide-cream/10">
              {membershipFee.methods.map((m) => (
                <li key={m.number} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <span className="text-sm text-white/85">{t.options.payment[m.key]}</span>
                  <span dir="ltr" className="font-display text-base font-bold tabular-nums text-white">
                    {m.number}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <InstallCard />
        </div>
      </div>

      <div className="relative border-t border-cream/10">
        <p className="container-site pt-5 text-center text-sm font-semibold text-gold">{quote(lang, t.club.motto)}</p>
        <div className="container-site flex flex-col items-center gap-2 py-5 text-xs text-white/80 sm:flex-row sm:justify-between">
          <p>
            © {year} {t.club.name}
          </p>
          <p>
            {t.footer.madeBy}{" "}
            <a
              href={whatsappLink(developer.wa)}
              target="_blank"
              rel="noopener noreferrer"
              title={`${t.footer.whatsapp} ${developer.phone}`}
              dir="ltr"
              className="font-semibold text-white underline-offset-4 transition hover:text-gold hover:underline"
            >
              {developer.name}
            </a>
          </p>
          <Link href="/admin" className="font-semibold text-white/80 transition hover:text-gold" rel="nofollow">
            {t.footer.leadersLogin}
          </Link>
        </div>
      </div>
    </footer>
  );
}

function FooterTitle({ id, icon, children }: { id: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mb-3.5 flex items-center justify-center gap-2 text-sm font-bold text-gold lg:justify-start">
      {icon}
      {children}
    </h2>
  );
}
