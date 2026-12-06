import Link from "next/link";
import { ArrowLeft, CalendarDays, CalendarPlus, IdCard, MapPin, Megaphone, Moon } from "lucide-react";
import { KINDS, fmtDay, fmtMonth, fmtWeekdayTime, type Announcement } from "@/lib/announcements";
import { RelativeWhen, ShareButton } from "./announcement-actions";

const STYLE = {
  campaign: {
    icon: IdCard,
    card: "bg-gradient-to-br from-brand via-brand-deep to-umber text-paper border-transparent",
    chip: "bg-gold text-ink",
    muted: "text-paper/70",
    date: "bg-paper/10 text-gold ring-1 ring-gold/30",
    cta: "bg-gold text-ink hover:bg-gold-soft",
    ghost: "text-paper/80 hover:bg-paper/10",
    lines: "text-gold/25",
  },
  evening: {
    icon: Moon,
    card: "bg-ink text-paper border-transparent",
    chip: "bg-paper/10 text-gold ring-1 ring-gold/30",
    muted: "text-paper/65",
    date: "bg-gold text-ink",
    cta: "bg-paper text-ink hover:bg-gold-soft",
    ghost: "text-paper/80 hover:bg-paper/10",
    lines: "text-clay/30",
  },
  event: {
    icon: CalendarDays,
    card: "bg-parchment text-ink border-brand/10",
    chip: "bg-sienna/12 text-sienna",
    muted: "text-ink/60",
    date: "bg-paper text-brand ring-1 ring-brand/15",
    cta: "bg-brand text-paper hover:bg-brand-deep",
    ghost: "text-ink/70 hover:bg-sand",
    lines: "text-clay/25",
  },
  notice: {
    icon: Megaphone,
    card: "bg-paper text-ink border-brand/15",
    chip: "bg-sand text-brand",
    muted: "text-ink/60",
    date: "bg-parchment text-brand ring-1 ring-brand/10",
    cta: "bg-brand text-paper hover:bg-brand-deep",
    ghost: "text-ink/70 hover:bg-parchment",
    lines: "text-clay/15",
  },
} as const;

export function AnnouncementCard({ a, featured = false, preview = false }: { a: Announcement; featured?: boolean; preview?: boolean }) {
  const s = STYLE[a.kind];
  const Icon = s.icon;
  const external = a.linkUrl?.startsWith("http");

  return (
    <article
      id={preview ? undefined : `a-${a.id}`}
      className={`group relative flex h-full scroll-mt-28 flex-col overflow-hidden rounded-[1.75rem] border p-6 shadow-[0_24px_60px_-40px_rgb(71_35_25/0.6)] transition duration-300 sm:p-7 ${s.card} ${
        preview ? "" : "hover:-translate-y-1 hover:shadow-[0_34px_70px_-40px_rgb(71_35_25/0.75)]"
      }`}
    >
      <svg aria-hidden viewBox="0 0 400 160" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full ${s.lines}`} fill="none">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={`M0 ${50 + i * 16} C 110 ${18 + i * 16}, 250 ${92 + i * 14}, 400 ${40 + i * 16}`} stroke="currentColor" />
        ))}
      </svg>

      <header className="relative flex items-start justify-between gap-4">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${s.chip}`}>
          <Icon className="size-3.5" />
          {KINDS[a.kind].label}
        </span>
        {a.startsAt && (
          <time dateTime={a.startsAt} className={`grid min-w-16 place-items-center rounded-2xl px-3 py-2 text-center leading-none ${s.date}`}>
            <span className="font-display text-2xl font-black">{fmtDay(a.startsAt)}</span>
            <span className="mt-1 text-[11px] font-semibold">{fmtMonth(a.startsAt)}</span>
          </time>
        )}
      </header>

      <div className="relative mt-5 flex-1">
        <h3 className={`font-display leading-[1.45] font-bold ${featured ? "text-2xl sm:text-[1.7rem]" : "text-xl"}`}>
          {a.title || "عنوان الإعلان"}
        </h3>
        {a.body && <p className={`mt-3 leading-7 ${s.muted}`}>{a.body}</p>}

        {(a.startsAt || a.location) && (
          <ul className={`mt-5 space-y-1.5 text-sm ${s.muted}`}>
            {a.startsAt && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0" />
                <span>
                  {fmtWeekdayTime(a.startsAt)} · <RelativeWhen iso={a.startsAt} />
                </span>
              </li>
            )}
            {a.location && (
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                {a.location}
              </li>
            )}
          </ul>
        )}
      </div>

      <footer className="relative mt-6 flex items-center gap-2">
        {a.linkUrl &&
          (external ? (
            <a href={a.linkUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${s.cta}`}>
              {a.linkLabel || "التفاصيل"}
              <ArrowLeft className="size-4" />
            </a>
          ) : (
            <Link href={a.linkUrl} className={`group/cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${s.cta}`}>
              {a.linkLabel || "التفاصيل"}
              <ArrowLeft className="size-4 transition-transform group-hover/cta:-translate-x-1" />
            </Link>
          ))}
        <span className="ms-auto flex items-center gap-1">
          {a.startsAt && !preview && (
            <a href={`/api/announcements/${a.id}/ics`} aria-label="أضف إلى التقويم" title="أضف إلى التقويم" className={`grid size-10 place-items-center rounded-full transition ${s.ghost}`}>
              <CalendarPlus className="size-[1.1rem]" />
            </a>
          )}
          {!preview && <ShareButton id={a.id} title={a.title} className={s.ghost} />}
        </span>
      </footer>
    </article>
  );
}
