import Link from "next/link";
import { club, contacts, developer, navigation, whatsappLink } from "@/content/site";
import { BrandLink, DuneLines, WhatsAppIcon } from "./brand";

export function SiteFooter() {
  return (
    <footer className="grain relative overflow-hidden bg-ink text-paper/75">
      <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full text-clay/40" />
      <div className="container-site relative grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <BrandLink tone="light" />
          <p className="font-serif text-lg text-gold">«{club.motto}»</p>
        </div>

        <nav aria-label="روابط">
          <ul className="space-y-2.5 text-sm">
            {navigation.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition hover:text-gold">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/join" className="transition hover:text-gold">
                الانتساب
              </Link>
            </li>
          </ul>
        </nav>

        <ul className="space-y-2.5 text-sm">
          {contacts.map((c) => (
            <li key={c.wa}>
              <a
                href={whatsappLink(c.wa)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition hover:text-gold"
              >
                <WhatsAppIcon className="size-4 text-gold" />
                <span dir="ltr" className="tabular-nums">
                  {c.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative border-t border-paper/10">
        <div className="container-site flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-xs text-paper/45">
          <p>
            © {new Date().getFullYear()} {club.name}
          </p>
          <p className="order-last w-full sm:order-none sm:w-auto">
            تصميم وتطوير{" "}
            <a
              href={whatsappLink(developer.wa)}
              target="_blank"
              rel="noopener noreferrer"
              title={`واتساب ${developer.phone}`}
              dir="ltr"
              className="font-semibold text-paper/70 underline-offset-4 transition hover:text-gold hover:underline"
            >
              {developer.name}
            </a>
          </p>
          <Link href="/admin" className="transition hover:text-gold" rel="nofollow">
            دخول القادة
          </Link>
        </div>
      </div>
    </footer>
  );
}
