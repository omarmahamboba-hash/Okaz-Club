import { intlLocale, type Locale } from "@/i18n/config";
import { z } from "zod";

export const KINDS = {
  campaign: { label: "حملة" },
  evening: { label: "أمسية" },
  event: { label: "فعالية" },
  notice: { label: "تنبيه" },
} as const;

export type Kind = keyof typeof KINDS;
export const KIND_KEYS = Object.keys(KINDS) as [Kind, ...Kind[]];

export type Announcement = {
  id: string;
  kind: Kind;
  title: string;
  body: string;
  /** ISO — موعد الفعالية (بتوقيت نواكشوط = UTC) */
  startsAt: string | null;
  location: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
  pinned: boolean;
  published: boolean;
  createdAt: string;
};

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

export const announcementSchema = z.object({
  kind: z.enum(KIND_KEYS, { error: "اختر النوع" }),
  title: z.string().trim().min(3, "العنوان قصير جدًا").max(80, "80 حرفًا كحد أقصى"),
  body: z.string().trim().max(280, "280 حرفًا كحد أقصى").default(""),
  // قيمة حقل datetime-local مثل 2026-12-10T20:00 — موريتانيا على UTC
  startsAt: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(v) ? v : `${v}Z`);
      if (Number.isNaN(d.getTime())) {
        ctx.addIssue({ code: "custom", message: "تاريخ غير صالح" });
        return z.NEVER;
      }
      return d.toISOString();
    }),
  location: optional(80),
  linkUrl: optional(300).refine((v) => v === null || v.startsWith("/") || /^https:\/\//.test(v), "رابط يبدأ بـ https:// أو /"),
  linkLabel: optional(30),
  pinned: z.boolean(),
  published: z.boolean(),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;

/** يُخفى الحدث تلقائيًا بعد انتهاء يومه */
export function isVisible(a: Announcement, now = Date.now()) {
  if (!a.published) return false;
  if (a.startsAt && (a.kind === "evening" || a.kind === "event")) return new Date(a.startsAt).getTime() > now - 6 * 3600_000;
  return true;
}

export function sortForDisplay(list: Announcement[]) {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const ta = a.startsAt ? new Date(a.startsAt).getTime() : Infinity;
    const tb = b.startsAt ? new Date(b.startsAt).getTime() : Infinity;
    if (ta !== tb) return ta - tb;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

const TZ = "Africa/Nouakchott";
export const fmtDay = (iso: string, lang: Locale = "ar") => new Intl.DateTimeFormat(intlLocale(lang), { day: "numeric", timeZone: TZ }).format(new Date(iso));
export const fmtMonth = (iso: string, lang: Locale = "ar") => new Intl.DateTimeFormat(intlLocale(lang), { month: "long", timeZone: TZ }).format(new Date(iso));
export const fmtWeekdayTime = (iso: string, lang: Locale = "ar") =>
  new Intl.DateTimeFormat(intlLocale(lang), { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: TZ }).format(new Date(iso));
export const fmtFull = (iso: string) =>
  new Intl.DateTimeFormat("ar-u-nu-latn", { dateStyle: "full", timeStyle: "short", timeZone: TZ }).format(new Date(iso));
