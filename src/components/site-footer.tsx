import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { club, contacts, developer, membershipFee, navigation, whatsappLink } from "@/content/site";
import { BrandLink, DuneLines, WhatsAppIcon } from "./brand";
import { InstallButton } from "./pwa";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="grain relative overflow-hidden bg-ink text-paper/70">
      <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full text-clay/35" />

      {/* دعوة الانتساب */}
      <div className="relative border-b border-paper/10">
        <div className="container-site flex flex-col items-center justify-between gap-5 py-9 text-center sm:flex-row sm:text-start">
          <div>
            <p className="font-display text-xl font-bold text-paper sm:text-2xl">كن جزءًا من عكاظ</p>
            <p className="mt-1 text-sm text-paper/55">
              الانتساب مفتوح لكل التخصصات · {membershipFee.amount} أوقيات فقط
            </p>
          </div>
          <Link
            href="/join"
            className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-gold px-6 py-3.5 font-display font-bold text-ink transition hover:bg-gold-soft active:scale-[0.98]"
          >
            انتسب الآن
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          </Link>
        </div>
      </div>

      <div className="container-site relative grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
        {/* الهوية */}
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <BrandLink tone="light" />
          <p className="max-w-xs text-sm leading-7 text-paper/55">{club.description}</p>
          <p className="flex items-center gap-2 text-xs text-paper/45">
            <MapPin className="size-3.5 text-gold/70" />
            {club.faculty} · {club.university}
          </p>
        </div>

        <FooterCol title="الموقع">
          {[...navigation, { href: "/join", label: "الانتساب" }].map((n) => (
            <li key={n.href}>
              <Link href={n.href} className="transition hover:text-gold">
                {n.label}
              </Link>
            </li>
          ))}
        </FooterCol>

        <FooterCol title="تواصل عبر واتساب">
          {contacts.map((c) => (
            <li key={c.wa}>
              <a href={whatsappLink(c.wa)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-gold">
                <WhatsAppIcon className="size-4 text-gold/80" />
                <span dir="ltr" className="tabular-nums">
                  {c.label}
                </span>
              </a>
            </li>
          ))}
        </FooterCol>

        <FooterCol title="رسوم الانتساب">
          {membershipFee.methods.map((m) => (
            <li key={m.number} className="flex items-baseline gap-3">
              <span className="text-paper/45">{m.name}</span>
              <span dir="ltr" className="font-semibold tabular-nums text-paper/80">
                {m.number}
              </span>
            </li>
          ))}
          <li className="pt-1 font-serif text-base text-gold">«{club.motto}»</li>
        </FooterCol>
      </div>

      <div className="relative border-t border-paper/10">
        <div className="container-site flex flex-col items-center gap-3 py-5 text-xs text-paper/40 sm:flex-row sm:justify-between">
          <p>
            © {year} {club.name}
          </p>
          <p>
            تصميم وتطوير{" "}
            <a
              href={whatsappLink(developer.wa)}
              target="_blank"
              rel="noopener noreferrer"
              title={`واتساب ${developer.phone}`}
              dir="ltr"
              className="font-semibold text-paper/65 underline-offset-4 transition hover:text-gold hover:underline"
            >
              {developer.name}
            </a>
          </p>
          <div className="flex items-center gap-4">
            <InstallButton className="inline-flex items-center gap-1.5 rounded-full bg-paper/10 px-3 py-1.5 font-semibold text-paper/80 ring-1 ring-paper/15 transition hover:bg-paper/15 hover:text-gold" />
            <Link href="/admin" className="transition hover:text-gold" rel="nofollow">
              دخول القادة
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-4 text-xs font-bold tracking-wide text-gold/80">{title}</p>
      <ul className="space-y-3 text-sm">{children}</ul>
    </div>
  );
}
