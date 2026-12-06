import Link from "next/link";
import { ArrowLeft, Calendar, Camera, Feather, Handshake, Lamp, ScrollText, Sparkles, Users } from "lucide-react";
import { about, club, committees } from "@/content/site";
import { allLeaders, president } from "@/content/leaders";
import { listPublicAnnouncements } from "@/lib/announcements-store";
import { AnnouncementCard } from "@/components/announcement-card";
import { DuneLines, Logo } from "@/components/brand";
import { Avatar } from "@/components/avatar";

export const revalidate = 60;

const committeeIcons = { feather: Feather, camera: Camera, handshake: Handshake, calendar: Calendar, users: Users };
const goalIcons = { lamp: Lamp, sparkles: Sparkles, users: Users, scroll: ScrollText };

export default async function HomePage() {
  const announcements = await listPublicAnnouncements();
  const campaignOpen = announcements.some((a) => a.kind === "campaign");

  return (
    <>
      {/* ============ البطل ============ */}
      <section className="relative -mt-[4.5rem] overflow-hidden bg-parchment pt-[4.5rem]">
        <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] w-full text-clay/35" />
        <div className="pointer-events-none absolute top-[-15%] left-[-10%] size-[36rem] rounded-full bg-gold/20 blur-[120px]" />

        <div className="container-site relative grid items-center gap-10 pt-6 pb-8 md:grid-cols-[1.2fr_1fr] md:pt-14 md:pb-20">
          <div className="animate-rise text-center md:text-start">
            {campaignOpen && (
              <Link
                href="/join"
                className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-brand/15 bg-paper/70 px-4 py-1.5 text-xs font-semibold text-brand backdrop-blur transition hover:border-brand/30"
              >
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-clay opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-clay" />
                </span>
                الانتساب مفتوح · {club.season}
              </Link>
            )}

            <h1 className="font-display text-[2.6rem] leading-[1.25] font-black text-ink sm:text-6xl lg:text-[4.25rem] lg:whitespace-nowrap">{club.name}</h1>
            <p className="mt-3 font-serif text-xl text-umber sm:mt-5 sm:text-3xl">«{club.motto}»</p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:mt-9 sm:gap-3 md:justify-start">
              <Link
                href="/join"
                className="group inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 font-display font-bold text-paper shadow-[0_20px_40px_-18px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.98]"
              >
                انتسب إلى النادي
                <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
              </Link>
              {announcements.length > 0 && (
                <a href="#announcements" className="inline-flex items-center gap-2 rounded-full px-5 py-4 font-semibold text-ink/80 transition hover:text-brand">
                  الإعلانات
                  <span className="grid size-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-paper">{announcements.length}</span>
                </a>
              )}
            </div>
          </div>

          <div className="relative mx-auto hidden w-full max-w-sm animate-rise [animation-delay:120ms] md:block">
            <div className="absolute inset-0 rounded-full bg-brand shadow-[0_40px_80px_-30px_rgb(71_35_25/0.7)]" />
            <div className="absolute inset-[3.5%] rounded-full bg-paper" />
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
          <h2 id="ann-title" className="mb-5 font-display text-2xl font-bold text-ink sm:mb-8 sm:text-3xl">
            الإعلانات
          </h2>

          {announcements.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-brand/20 p-10 text-center text-ink/50">لا توجد إعلانات حاليًا.</p>
          ) : (
            <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
              {announcements.map((a, i) => (
                <div
                  key={a.id}
                  className={`w-[85%] shrink-0 snap-center sm:w-auto ${i === 0 && announcements.length !== 2 ? "sm:col-span-2" : ""}`}
                >
                  <AnnouncementCard a={a} featured={i === 0} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ============ من نحن ============ */}
      <section className="pb-16 sm:pb-24" aria-labelledby="about-title">
        <div className="container-site grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <p className="mb-3 text-sm font-semibold text-clay">من نحن</p>
            <h2 id="about-title" className="font-display text-3xl leading-tight font-bold text-ink sm:text-4xl">
              منبرٌ طلابي لكل التخصصات
            </h2>
            <p className="mt-5 font-serif text-xl leading-[1.9] text-umber sm:text-[1.4rem]">{about.lead}</p>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:gap-4">
            {about.goals.map((g, i) => {
              const Icon = goalIcons[g.icon];
              return (
                <li
                  key={g.title}
                  className={`rounded-3xl p-5 sm:p-6 ${i === 0 || i === 3 ? "bg-brand text-paper" : "bg-parchment text-ink"}`}
                >
                  <Icon className={`size-6 ${i === 0 || i === 3 ? "text-gold" : "text-brand"}`} />
                  <h3 className="mt-4 font-display text-[0.95rem] leading-7 font-bold sm:text-base">{g.title}</h3>
                  <p className={`mt-1 text-sm leading-6 ${i === 0 || i === 3 ? "text-paper/70" : "text-ink/55"}`}>{g.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ============ اللجان ============ */}
      <section className="border-y border-brand/10 bg-parchment py-16 sm:py-20" aria-labelledby="com-title">
        <div className="container-site">
          <h2 id="com-title" className="mb-8 font-display text-3xl font-bold text-ink">
            اختر لجنتك
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {committees.map((c, i) => {
              const Icon = committeeIcons[c.icon];
              return (
                <Link
                  key={c.name}
                  href={`/join?committee=${encodeURIComponent(c.name)}`}
                  className={`group flex flex-col rounded-3xl border border-brand/10 bg-paper p-5 transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_24px_50px_-30px_rgb(71_35_25/0.5)] active:scale-[0.98] sm:p-6 ${
                    i === committees.length - 1 ? "col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <span className="grid size-11 place-items-center rounded-2xl bg-sand text-brand transition group-hover:bg-brand group-hover:text-paper">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-display text-[0.95rem] leading-7 font-bold text-ink">{c.name}</h3>
                  <p className="mt-1.5 hidden flex-1 text-sm leading-6 text-ink/55 sm:block">{c.summary}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand opacity-70 transition group-hover:opacity-100">
                    انضم
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" />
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
            href="/leaders"
            className="group grain relative flex flex-col items-center gap-8 overflow-hidden rounded-[2.25rem] bg-ink p-8 text-paper sm:flex-row sm:p-12"
          >
            <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-clay/30" />
            <div className="relative flex -space-x-3 space-x-reverse">
              {allLeaders.slice(0, 6).map((l) => (
                <Avatar key={l.name} leader={l} className="size-11 ring-4 ring-ink sm:size-16" />
              ))}
              <span className="grid size-11 place-items-center rounded-full bg-gold text-sm font-bold text-ink ring-4 ring-ink sm:size-16">
                +{allLeaders.length - 6}
              </span>
            </div>
            <div className="relative flex-1 text-center sm:text-start">
              <p className="font-display text-2xl font-bold">المكتب التنفيذي</p>
              <p className="mt-1 text-paper/60">برئاسة {president.name}</p>
            </div>
            <span className="relative grid size-12 place-items-center rounded-full bg-paper/10 transition group-hover:bg-gold group-hover:text-ink">
              <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-0.5" />
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
