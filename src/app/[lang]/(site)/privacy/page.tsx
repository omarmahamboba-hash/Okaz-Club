import type { Metadata } from "next";
import Link from "next/link";
import { feeText, fill, getDict, href, isLocale, type Locale } from "@/i18n";
import { sharePreview } from "@/lib/seo";
import { PageHero } from "@/components/section";
import { ContactList } from "@/components/contact-list";

async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : "ar";
}

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = getDict(lang);
  return {
    title: t.meta.privacyTitle,
    description: t.meta.privacyDescription,
    ...sharePreview({ lang, path: "/privacy", title: t.meta.privacyTitle, description: t.meta.privacyShareDescription }),
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const lang = await langOf(params);
  const t = getDict(lang);
  const p = t.privacy;

  return (
    <>
      <PageHero eyebrow={t.club.name} title={p.title} />

      <article className="container-site max-w-3xl space-y-14 py-12 sm:py-16">
        <section aria-labelledby="privacy-title">
          <h2 id="privacy-title" className="font-display text-2xl font-bold text-ink">
            {p.policyTitle}
          </h2>
          <p className="mt-3 leading-8 text-ink/65">{p.policyLead}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {p.sections.map((b) => (
              <div key={b.title} className="rounded-3xl bg-parchment p-5 sm:p-6">
                <h3 className="font-display font-bold text-ink">{b.title}</h3>
                <ul className="mt-3 space-y-2 text-sm leading-7 text-ink/70">
                  {b.items.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-3 size-1.5 shrink-0 rounded-full bg-clay" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="terms-title">
          <h2 id="terms-title" className="font-display text-2xl font-bold text-ink">
            {p.termsTitle}
          </h2>
          <ol className="mt-6 space-y-4">
            {p.terms.map((term, i) => (
              <li key={term} className="flex gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sand font-display text-sm font-bold text-brand">{i + 1}</span>
                <p className="pt-1 leading-7 text-ink/75">{fill(term, { fee: feeText(lang) })}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="contact-title" className="rounded-3xl border border-brand/10 p-5 sm:p-6">
          <h2 id="contact-title" className="font-display font-bold text-ink">
            {p.contactTitle}
          </h2>
          <p className="mt-1 mb-4 text-sm text-ink/55">{p.contactLead}</p>
          <ContactList labels={t.contacts} />
        </section>

        <p className="text-center text-sm text-ink/50">
          <Link href={href(lang, "/join")} className="font-semibold text-brand hover:underline">
            {p.backToJoin}
          </Link>
        </p>
      </article>
    </>
  );
}
