import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarHeart, ChevronDown, IdCard, Mic, Sparkles, Users } from "lucide-react";
import { club, membershipFee } from "@/content/site";
import { feeText, fill, getDict, href, isLocale, type Locale } from "@/i18n";
import { sharePreview } from "@/lib/seo";
import { PageHero } from "@/components/section";
import { ContactList } from "@/components/contact-list";
import { JoinForm } from "./join-form";
import { FeeBox } from "./fee-box";

async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : "ar";
}

export async function generateMetadata({ params }: PageProps<"/[lang]/join">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = getDict(lang);
  return {
    title: t.meta.joinTitle,
    description: t.meta.joinDescription,
    ...sharePreview({ lang, path: "/join", title: t.meta.joinShareTitle, description: fill(t.meta.joinShareDescription, { fee: feeText(lang) }) }),
  };
}

const benefitIcons = { idcard: IdCard, mic: Mic, users: Users, calendar: CalendarHeart, sparkles: Sparkles };

export default async function JoinPage({ params }: PageProps<"/[lang]/join">) {
  const lang = await langOf(params);
  const t = getDict(lang);
  const vars = { fee: feeText(lang), bankily: membershipFee.methods[0].number, masrvi: membershipFee.methods[1].number };

  return (
    <>
      <PageHero eyebrow={fill(t.join.eyebrow, { season: club.season })} title={t.join.title} />

      <section className="py-10 sm:py-16">
        <div className="container-site grid items-start gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
          <Suspense>
            <JoinForm />
          </Suspense>

          <aside className="space-y-5 lg:sticky lg:top-28">
            <div className="rounded-3xl border border-brand/10 p-5 sm:p-6">
              <p className="mb-4 font-display font-bold text-ink">{t.join.howTitle}</p>
              <ol className="relative space-y-5 before:absolute before:inset-y-3 before:start-[0.95rem] before:w-px before:bg-brand/15">
                {t.join.steps.map((s, i) => (
                  <li key={s.title} className="relative flex gap-3.5">
                    <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-sand font-display text-sm font-bold text-brand ring-4 ring-paper">{i + 1}</span>
                    <div>
                      <p className="text-sm font-bold text-ink">{fill(s.title, vars)}</p>
                      <p className="mt-0.5 text-xs leading-6 text-ink/55">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <FeeBox />

            <div className="rounded-3xl bg-parchment p-5 sm:p-6">
              <p className="font-display font-bold text-ink">{t.join.teamTitle}</p>
              <p className="mt-1 mb-4 text-xs text-ink/55">{t.join.teamLead}</p>
              <ContactList labels={t.contacts} />
            </div>
          </aside>
        </div>
      </section>

      {/* ============ لماذا تنتسب ============ */}
      <section className="border-y border-brand/10 bg-parchment py-14 sm:py-20" aria-labelledby="benefits-title">
        <div className="container-site">
          <h2 id="benefits-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {t.join.benefitsTitle}
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {t.join.benefits.map((b) => {
              const Icon = benefitIcons[b.icon as keyof typeof benefitIcons];
              return (
                <li key={b.title} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-gold">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-ink">{b.title}</h3>
                    <p className="mt-1 text-sm leading-7 text-ink/60">{b.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ============ الأسئلة الشائعة ============ */}
      <section className="py-14 sm:py-20" aria-labelledby="faq-title">
        <div className="container-site max-w-3xl">
          <h2 id="faq-title" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            {t.join.faqTitle}
          </h2>
          <div className="mt-6 divide-y divide-brand/10 border-y border-brand/10">
            {t.join.faq.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer touch-manipulation list-none items-center justify-between gap-4 py-4 font-semibold text-ink transition hover:text-brand [&::-webkit-details-marker]:hidden">
                  {fill(f.q, vars)}
                  <ChevronDown className="size-5 shrink-0 text-brand/60 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-sm leading-7 text-ink/65">{fill(f.a, vars)}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-sm text-ink/55">
            {t.join.readAlso}{" "}
            <Link href={href(lang, "/privacy")} className="font-semibold text-brand underline-offset-4 hover:underline">
              {t.join.privacyLink}
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
