import type { Metadata } from "next";
import { sharePreview } from "@/lib/seo";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { club } from "@/content/site";
import { fill, getDict, href, isLocale, label, type Dict, type Locale } from "@/i18n";
import { bureau, officers, president, type Leader } from "@/content/leaders";
import { PageHero } from "@/components/section";
import { Avatar } from "@/components/avatar";

async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : "ar";
}

export async function generateMetadata({ params }: PageProps<"/[lang]/leaders">): Promise<Metadata> {
  const lang = await langOf(params);
  const t = getDict(lang);
  const description = fill(t.meta.leadersDescription, { season: club.season });
  return { title: t.meta.leadersTitle, description, ...sharePreview({ lang, path: "/leaders", title: t.meta.leadersShareTitle, description }) };
}

export default async function LeadersPage({ params }: PageProps<"/[lang]/leaders">) {
  const lang = await langOf(params);
  const t = getDict(lang);

  return (
    <>
      <PageHero eyebrow={fill(t.leaders.eyebrow, { season: club.season })} title={t.leaders.title} />

      <section className="py-14 sm:py-20">
        <div className="container-site space-y-14">
          {/* الرئيس */}
          <figure className="mx-auto flex max-w-sm animate-rise flex-col items-center text-center">
            <div className="relative">
              <div className="absolute -inset-3 rounded-[2.6rem] bg-gradient-to-br from-gold/50 via-clay/30 to-transparent blur-xl" />
              <Avatar leader={president} sizes="240px" shape="rounded-[2.25rem]" className="size-52 ring-4 ring-paper sm:size-60" />
            </div>
            <figcaption className="mt-6">
              <span className="rounded-full bg-brand px-4 py-1 text-xs font-bold text-cream">{label(t.options.roles, president.role)}</span>
              <p lang="ar" className="mt-3 font-display text-3xl font-black text-ink">
                {president.name}
              </p>
            </figcaption>
          </figure>

          {/* النواب والأمين العام */}
          <ul className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-3">
            {bureau.map((l, i) => (
              <li key={l.name} className="animate-rise" style={{ animationDelay: `${80 + i * 60}ms` }}>
                <LeaderCard leader={l} t={t} />
              </li>
            ))}
          </ul>

          {/* المسؤولون */}
          <div>
            <div className="mb-6 flex items-center gap-4">
              <span className="h-px flex-1 bg-brand/15" />
              <h2 className="font-display text-sm font-bold text-sienna">{t.leaders.officers}</h2>
              <span className="h-px flex-1 bg-brand/15" />
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {officers.map((l) => (
                <li key={l.name}>
                  <LeaderCard leader={l} t={t} compact />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="pb-20">
        <div className="container-site flex justify-center">
          <Link
            href={href(lang, "/join")}
            className="group inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 font-display font-bold text-cream shadow-[0_20px_40px_-18px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.98]"
          >
            {t.leaders.joinTeam}
            <ArrowLeft className="size-5 transition-transform ltr:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
          </Link>
        </div>
      </section>
    </>
  );
}

function LeaderCard({ leader, t, compact }: { leader: Leader; t: Dict; compact?: boolean }) {
  return (
    <figure
      className={`group flex h-full items-center rounded-3xl border border-brand/10 bg-paper transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-[0_24px_50px_-32px_rgb(71_35_25/0.55)] ${
        compact ? "flex-col gap-3 p-4 text-center sm:flex-row sm:gap-4 sm:text-start" : "flex-col gap-4 p-6 text-center"
      }`}
    >
      <Avatar
        leader={leader}
        sizes="128px"
        shape="rounded-2xl"
        className={`transition-transform duration-500 group-hover:scale-[1.03] ${compact ? "size-20" : "size-28"}`}
      />
      <figcaption className="min-w-0">
        <p className="text-xs font-bold text-sienna">{label(t.options.roles, leader.role)}</p>
        <p lang="ar" className={`mt-1 font-display font-bold text-ink ${compact ? "text-[0.95rem] leading-6" : "text-lg"}`}>{leader.name}</p>
      </figcaption>
    </figure>
  );
}
