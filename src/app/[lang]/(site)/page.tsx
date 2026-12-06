import Link from "next/link";
import { ArrowLeft, Calendar, Camera, Feather, Handshake, Users } from "lucide-react";
import { club, committees } from "@/content/site";
import { getDict, href, isLocale, quote, studentsWord, type Locale } from "@/i18n";
import { allLeaders, president } from "@/content/leaders";
import { listPublicAnnouncements } from "@/lib/announcements-store";
import { AnnouncementCard } from "@/components/announcement-card";
import { AnnouncementsCarousel } from "@/components/announcements-carousel";
import { DuneLines, Logo } from "@/components/brand";
import { Avatar } from "@/components/avatar";
import { countMembers } from "@/lib/registrations";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

const committeeIcons = { feather: Feather, camera: Camera, handshake: Handshake, calendar: Calendar, users: Users };
/** لون مميِّز لكل لجنة من ألوان الهوية */
const committeeTints = ["#cc6c37", "#9f5e11", "#a9512e", "#d99a2b", "#883a09"];

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "ar";
  const t = getDict(lang);
  const to = (path: string) => href(lang, path);
  const [announcements, joined, settings] = await Promise.all([listPublicAnnouncements(), countMembers(), getSettings()]);
  const campaignOpen = announcements.some((a) => a.kind === "campaign");

  return (
    <>
      {/* ============ البطل ============ */}
      <section className="relative -mt-[calc(4.5rem+env(safe-area-inset-top))] overflow-hidden bg-parchment pt-[calc(4.5rem+env(safe-area-inset-top))]">
        <DuneLines animated className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] w-full text-clay/35" />
        <div className="pointer-events-none absolute top-[-15%] left-[-10%] size-[36rem] rounded-full bg-gold/20 blur-[120px]" />

        <div className="container-site relative grid items-center gap-10 pt-6 pb-8 md:grid-cols-[1.2fr_1fr] md:pt-14 md:pb-20">
          <div className="animate-rise text-center md:text-start">
            {campaignOpen && (
              <Link
                href={to("/join")}
                className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-brand/15 bg-paper/70 px-4 py-1.5 text-xs font-semibold text-brand backdrop-blur transition hover:border-brand/30"
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-clay opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-clay" />
                </span>
                {t.home.campaignOpen} · {club.season}
              </Link>
            )}

            <h1 className="font-display text-[2.6rem] leading-[1.25] font-black text-ink sm:text-6xl lg:text-[4.25rem] lg:whitespace-nowrap">{t.club.name}</h1>
            <p className="mt-3 text-lg font-semibold text-umber sm:mt-5 sm:text-2xl">{quote(lang, t.club.motto)}</p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:mt-9 sm:gap-3 md:justify-start">
              <Link href={to("/join")} className="cta-legend group inline-flex items-center gap-3 rounded-full py-2 ps-7 pe-2 font-display text-lg font-bold text-cream">
                <span aria-hidden className="cta-legend__shine" />
                <span className="relative">{t.home.joinCta}</span>
                <span className="cta-legend__arrow relative grid size-10 place-items-center rounded-full bg-gold text-night shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]">
                  <ArrowLeft className="size-5 ltr:-scale-x-100" strokeWidth={2.5} />
                </span>
              </Link>
              {announcements.length > 0 && (
                <a href="#announcements" className="inline-flex items-center gap-2 rounded-full px-5 py-4 font-semibold text-ink/80 transition hover:text-brand">
                  {t.home.announcements}
                  <span className="grid size-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-cream">{announcements.length}</span>
                </a>
              )}
            </div>

            {settings.showMemberCounter && joined !== null && joined >= 3 && (
              <p className="mt-6 inline-flex items-center gap-3 rounded-full bg-paper/60 py-1.5 ps-1.5 pe-4 text-sm font-semibold text-umber ring-1 ring-brand/10 sm:mt-8">
                <span aria-hidden className="flex -space-x-2.5">
                  {["bg-clay", "bg-gold", "bg-brand"].map((c) => (
                    <span key={c} className={`grid size-7 place-items-center rounded-full ring-2 ring-paper ${c}`}>
                      <Users className="size-3.5 text-cream" />
                    </span>
                  ))}
                </span>
                <span>
                  {t.home.joinedBefore}{" "}
                  <b aria-hidden className="count-up font-display text-base font-black text-brand tabular-nums" style={{ "--to": joined } as React.CSSProperties} />
                  <span className="sr-only">{joined}</span> {studentsWord(lang, joined)} {t.home.joinedAfter}
                </span>
              </p>
            )}
          </div>

          <div className="relative mx-auto hidden w-full max-w-sm animate-rise [animation-delay:120ms] md:block">
            <div className="absolute inset-0 rounded-full bg-brand shadow-[0_40px_80px_-30px_rgb(71_35_25/0.7)]" />
            <div className="absolute inset-[3.5%] rounded-full bg-cream" />
            <div className="absolute inset-[6%] rounded-full border-[3px] border-brand" />
            <div className="relative aspect-square p-[17%]">
              <Logo priority className="h-full w-full object-contain" />
            </div>
          </div>
        </div>
      </section>

      {/* ============ الإعلانات ============ */}
      <section id="announcements" className="scroll-mt-20 pt-8 pb-16 sm:py-20" aria-labelledby="ann-title">
        <div className="container-site">
          {/* العنوان لقارئات الشاشة فقط: البطاقات تتحدث عن نفسها */}
          <h2 id="ann-title" className="sr-only">
            {t.home.announcements}
          </h2>

          {announcements.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-brand/20 p-10 text-center text-ink/50">{t.home.noAnnouncements}</p>
          ) : (
            <AnnouncementsCarousel>
              {announcements.map((a, i) => (
                <AnnouncementCard key={a.id} a={a} featured={i === 0} lang={lang} />
              ))}
            </AnnouncementsCarousel>
          )}
        </div>
      </section>

      {/* ============ من نحن ============ */}
      <section className="relative overflow-hidden pb-16 sm:pb-24" aria-labelledby="about-title">
        {/* بقع لونية ناعمة خلف اللوح الزجاجي */}
        <div aria-hidden className="pointer-events-none absolute top-6 right-[-6rem] size-72 rounded-full bg-gold/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute bottom-0 left-[-5rem] size-72 rounded-full bg-clay/20 blur-3xl" />
        <div className="container-site relative">
          <div className="glass relative mx-auto max-w-4xl overflow-hidden rounded-[2rem] p-6 sm:p-10">
            <span aria-hidden className="pointer-events-none absolute -top-6 left-6 font-display text-[9rem] leading-none font-black text-brand/[0.06] select-none sm:text-[12rem]">
              ”
            </span>
            <p className="relative mb-3 flex items-center gap-2 text-sm font-bold text-clay">
              <span className="h-px w-8 bg-clay/50" />
              {t.home.aboutEyebrow}
            </p>
            <h2 id="about-title" className="relative font-display text-[1.75rem] leading-tight font-extrabold text-ink sm:text-4xl">
              {t.home.aboutTitle}
            </h2>
            <p className="relative mt-5 text-[1.075rem] leading-[2.15] font-medium text-ink/70 sm:text-xl sm:leading-[2.2]">
              {t.home.about.split(/(\[[^\]]+\])/).map((part, i) =>
                part.startsWith("[") ? (
                  <mark key={i} className="highlight">
                    {part.slice(1, -1)}
                  </mark>
                ) : (
                  part
                ),
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ============ اللجان ============ */}
      <section className="relative overflow-hidden border-y border-brand/10 bg-parchment py-16 sm:py-20" aria-labelledby="com-title">
        {/* ألوان دافئة خلف البطاقات الزجاجية */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute top-[-4rem] right-[8%] size-80 rounded-full bg-gold/30 blur-3xl" />
          <div className="absolute bottom-[-5rem] left-[12%] size-80 rounded-full bg-clay/25 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 size-64 -translate-x-1/2 rounded-full bg-sienna/15 blur-3xl" />
        </div>

        <div className="container-site relative">
          <h2 id="com-title" className="font-display text-3xl font-extrabold text-ink">
            {t.home.committeesTitle}
          </h2>
          <p className="mt-2 mb-8 text-ink/60">{t.home.committeesLead}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {committees.map((c, i) => {
              const Icon = committeeIcons[c.icon];
              const tint = committeeTints[i % committeeTints.length];
              const shown = t.options.committees[c.name] ?? c;
              return (
                <Link
                  key={c.name}
                  href={to(`/join?committee=${encodeURIComponent(c.name)}`)}
                  style={{ "--tint": tint } as React.CSSProperties}
                  className={`glass group relative flex flex-col overflow-hidden rounded-[1.75rem] p-5 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgb(71_35_25/0.55)] active:scale-[0.98] sm:p-6 ${
                    i === committees.length - 1 ? "col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  {/* لمسة لونية خاصة بكل لجنة */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: "linear-gradient(155deg, color-mix(in oklab, var(--tint) 26%, transparent) 0%, transparent 62%)" }}
                  />
                  <span
                    className="relative grid size-12 place-items-center rounded-2xl text-cream shadow-[0_10px_24px_-10px_var(--tint)] transition-transform duration-300 group-hover:scale-105"
                    style={{ background: "linear-gradient(140deg, var(--tint), color-mix(in oklab, var(--tint) 70%, var(--color-night)))" }}
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="relative mt-5 font-display text-[0.95rem] leading-7 font-bold text-ink">{shown.name}</h3>
                  <p className="relative mt-1.5 hidden flex-1 text-sm leading-6 text-ink/60 sm:block">{shown.summary}</p>
                  <span className="relative mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                    {t.home.committeeJoin}
                    <ArrowLeft className="size-3.5 transition-transform ltr:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ القادة ============ */}
      <section className="py-16 sm:py-20">
        <div className="container-site">
          <Link
            href={to("/leaders")}
            className="group grain relative flex flex-col items-center gap-8 overflow-hidden rounded-[2.25rem] bg-night p-8 text-cream sm:flex-row sm:p-12"
          >
            <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-clay/30" />
            <div className="relative flex -space-x-3 space-x-reverse">
              {allLeaders.slice(0, 6).map((l) => (
                <Avatar key={l.name} leader={l} className="size-11 ring-4 ring-night sm:size-16" />
              ))}
              <span className="grid size-11 place-items-center rounded-full bg-gold text-sm font-bold text-night ring-4 ring-night sm:size-16">
                +{allLeaders.length - 6}
              </span>
            </div>
            <div className="relative flex-1 text-center sm:text-start">
              <p className="font-display text-2xl font-bold">{t.home.bureau}</p>
              <p className="mt-1 text-cream/60">
                {t.home.presidedBy} <span lang="ar">{president.name}</span>
              </p>
            </div>
            <span className="relative grid size-12 place-items-center rounded-full bg-cream/10 transition group-hover:bg-gold group-hover:text-night">
              <ArrowLeft className="size-5 transition-transform ltr:-scale-x-100 ltr:group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
