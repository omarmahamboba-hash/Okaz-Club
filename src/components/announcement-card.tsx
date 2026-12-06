import Link from "next/link";
import { ArrowLeft, CalendarDays, CalendarPlus, IdCard, MapPin, Megaphone, Moon } from "lucide-react";
import { fmtDay, fmtMonth, fmtWeekdayTime, type Announcement } from "@/lib/announcements";
import { getDict, href, type Locale } from "@/i18n";
import { RelativeWhen, ShareButton } from "./announcement-actions";

const STYLE = {
  campaign: {
    icon: IdCard,
    card: "bg-gradient-to-br from-brand via-brand-deep to-[#472319] text-cream border-transparent",
    chip: "bg-gold text-night",
    muted: "text-cream/70",
    date: "bg-cream/10 text-gold ring-1 ring-gold/30",
    cta: "bg-gold text-night hover:bg-gold-soft",
    ghost: "text-cream/80 hover:bg-cream/10",
    lines: "text-gold/25",
  },
  evening: {
    icon: Moon,
    card: "bg-night text-cream border-transparent",
    chip: "bg-cream/10 text-gold ring-1 ring-gold/30",
    muted: "text-cream/65",
    date: "bg-gold text-night",
    cta: "bg-cream text-night hover:bg-gold-soft",
    ghost: "text-cream/80 hover:bg-cream/10",
    lines: "text-clay/30",
  },
  event: {
    icon: CalendarDays,
    card: "bg-parchment text-ink border-brand/10",
    chip: "bg-sienna/12 text-sienna",
    muted: "text-ink/60",
    date: "bg-paper text-brand ring-1 ring-brand/15",
    cta: "bg-brand text-cream hover:bg-brand-deep",
    ghost: "text-ink/70 hover:bg-sand",
    lines: "text-clay/25",
  },
  notice: {
    icon: Megaphone,
    card: "bg-paper text-ink border-brand/15",
    chip: "bg-sand text-brand",
    muted: "text-ink/60",
    date: "bg-parchment text-brand ring-1 ring-brand/10",
    cta: "bg-brand text-cream hover:bg-brand-deep",
    ghost: "text-ink/70 hover:bg-parchment",
    lines: "text-clay/15",
  },
} as const;

export function AnnouncementCard({ a, featured = false, preview = false, lang = "ar" }: { a: Announcement; featured?: boolean; preview?: boolean; lang?: Locale }) {
  const t = getDict(lang);
  // يكتبها القادة بالعربية: في الصفحة الفرنسية يبقى نصها عربيًا باتجاهه الصحيح
  const text = lang === "ar" ? {} : ({ lang: "ar", dir: "rtl" } as const);
  const s = STYLE[a.kind];
  const Icon = s.icon;
  const external = a.linkUrl?.startsWith("http");

  return (
    <article
      id={preview ? undefined : `a-${a.id}`}
      className={`group relative flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[1.75rem] border p-5 shadow-[0_24px_60px_-40px_rgb(71_35_25/0.6)] sm:p-7 ${s.card}`}
    >
      <svg aria-hidden viewBox="0 0 400 160" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full ${s.lines}`} fill="none">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M0 ${50 + i * 16} C 110 ${18 + i * 16}, 250 ${92 + i * 14}, 400 ${40 + i * 16}`} stroke="currentColor" />
        ))}
      </svg>

      <header className="relative flex items-start justify-between gap-4">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${s.chip}`}>
          <Icon className="size-3.5" />
          {t.announcements.kinds[a.kind]}
        </span>
        {a.startsAt && (
          <time dateTime={a.startsAt} className={`grid min-w-14 place-items-center rounded-2xl px-3 py-1.5 text-center leading-none sm:min-w-16 sm:py-2 ${s.date}`}>
            <span className="font-display text-xl font-black sm:text-2xl">{fmtDay(a.startsAt, lang)}</span>
            <span className="mt-1 text-[11px] font-semibold">{fmtMonth(a.startsAt, lang)}</span>
          </time>
        )}
      </header>

      <div className="relative mt-3.5 max-w-3xl flex-1 sm:mt-4">
        {t.announcements.originalLanguage && <p className={`mb-1.5 text-[11px] font-semibold italic ${s.muted}`}>{t.announcements.originalLanguage}</p>}
        <h3 {...text} className={`font-display leading-[1.45] font-bold ${featured ? "text-xl sm:text-[1.7rem]" : "text-lg sm:text-xl"}`}>
          {a.title || t.announcements.untitled}
        </h3>
        {a.body && <p {...text} className={`mt-2 line-clamp-2 leading-7 sm:line-clamp-3 ${s.muted}`}>{a.body}</p>}

        {(a.startsAt || a.location) && (
          <ul className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm ${s.muted}`}>
            {a.startsAt && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0" />
                <span>
                  {fmtWeekdayTime(a.startsAt, lang)} · <RelativeWhen iso={a.startsAt} />
                </span>
              </li>
            )}
            {a.location && (
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                <span {...text}>{a.location}</span>
              </li>
            )}
          </ul>
        )}
      </div>

      <footer className="relative mt-4 flex items-center gap-2 sm:mt-6">
        {a.linkUrl &&
          (external ? (
            <a href={a.linkUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${s.cta}`}>
              {a.linkLabel ? <span {...text}>{a.linkLabel}</span> : t.announcements.details}
              <ArrowLeft className="size-4 ltr:-scale-x-100" />
            </a>
          ) : (
            <Link href={href(lang, a.linkUrl)} className={`group/cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${s.cta}`}>
              {a.linkLabel ? <span {...text}>{a.linkLabel}</span> : t.announcements.details}
              <ArrowLeft className="size-4 transition-transform ltr:-scale-x-100 ltr:group-hover/cta:translate-x-1 rtl:group-hover/cta:-translate-x-1" />
            </Link>
          ))}
        <span className="ms-auto flex items-center gap-1">
          {a.startsAt && !preview && (
            <a href={`/api/announcements/${a.id}/ics`} aria-label={t.announcements.addToCalendar} title={t.announcements.addToCalendar} className={`grid size-10 place-items-center rounded-full transition ${s.ghost}`}>
              <CalendarPlus className="size-[1.1rem]" />
            </a>
          )}
          {!preview && <ShareButton id={a.id} title={a.title} className={s.ghost} />}
        </span>
      </footer>
    </article>
  );
}
