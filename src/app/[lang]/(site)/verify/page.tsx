import type { Metadata } from "next";
import { headers } from "next/headers";
import { BadgeCheck, Clock3, ScanLine, ShieldX } from "lucide-react";
import { club } from "@/content/site";
import { fill, getDict, isLocale, type Locale } from "@/i18n";
import { PageHero } from "@/components/section";
import { cardHolder } from "@/lib/registrations";
import { checkCardCode, formatCode, normalizeCode } from "@/lib/card-code";
import { clientIp, rateLimit } from "@/lib/rate-limit";

async function langOf(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : "ar";
}

export async function generateMetadata({ params }: PageProps<"/[lang]/verify">): Promise<Metadata> {
  const t = getDict(await langOf(params));
  // صفحة أداة: لا تُفهرس، ونتائجها لا تُخزَّن
  return { title: t.verify.metaTitle, robots: { index: false, follow: false } };
}

type Result =
  | { kind: "valid"; holder: NonNullable<Awaited<ReturnType<typeof cardHolder>>> }
  | { kind: "invalid" }
  | { kind: "rate" };

/** التحقق من بطاقة: رمز QR على البطاقة يفتح هذه الصفحة بالرقم والرمز */
export default async function VerifyPage({ params, searchParams }: PageProps<"/[lang]/verify">) {
  const lang = await langOf(params);
  const t = getDict(lang);
  const sp = await searchParams;
  const n = typeof sp.n === "string" ? sp.n.replace(/\D/g, "").slice(0, 8) : "";
  const c = typeof sp.c === "string" ? normalizeCode(sp.c).slice(0, 12) : "";
  const serial = n ? n.padStart(4, "0") : "";

  let result: Result | null = null;
  if (serial && c) {
    const ip = clientIp(await headers());
    if (!(await rateLimit(`verify:${ip}`, 30, 10 * 60_000))) result = { kind: "rate" };
    else {
      const holder = await cardHolder(serial).catch(() => null);
      // رسالة واحدة لكل فشل: لا نكشف إن كان الرقم موجودًا
      result = holder && (await checkCardCode(serial, c).catch(() => false)) ? { kind: "valid", holder } : { kind: "invalid" };
    }
  }

  const field =
    "block w-full rounded-2xl border border-brand/15 bg-parchment/40 px-4 py-3.5 text-center font-display text-lg font-bold tracking-wider text-ink uppercase tabular-nums outline-none transition focus:border-brand/60 focus:bg-paper focus:ring-4 focus:ring-gold/25";

  return (
    <>
      <PageHero eyebrow={t.verify.eyebrow} title={t.verify.title} />

      <section className="container-site max-w-xl space-y-6 py-10 sm:py-14">
        {result?.kind === "valid" && <Valid t={t} holder={result.holder} serial={serial} code={c} />}
        {result?.kind === "invalid" && (
          <div role="alert" className="flex items-start gap-3.5 rounded-3xl bg-sienna/10 p-5 ring-1 ring-sienna/25">
            <ShieldX className="mt-0.5 size-8 shrink-0 text-sienna" />
            <div>
              <p className="font-display text-xl font-black text-sienna">{t.verify.invalidTitle}</p>
              <p className="mt-1 text-sm leading-7 text-ink/70">{t.verify.invalidLead}</p>
            </div>
          </div>
        )}
        {result?.kind === "rate" && <p className="rounded-2xl bg-sienna/10 p-4 text-sm text-sienna">{t.verify.rate}</p>}

        <form method="get" className="rounded-[2rem] border border-brand/10 bg-paper p-6 shadow-[0_30px_80px_-40px_rgb(71_35_25/0.45)] sm:p-8">
          <p className="flex items-start gap-2.5 text-sm leading-7 text-ink/65">
            <ScanLine className="mt-1 size-5 shrink-0 text-brand" />
            {t.verify.lead}
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1.4fr]">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">{t.verify.serial}</span>
              <input name="n" inputMode="numeric" dir="ltr" required defaultValue={serial} placeholder="0001" maxLength={8} className={field} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink">{t.verify.code}</span>
              <input name="c" dir="ltr" required defaultValue={c ? formatCode(c) : ""} placeholder="XXXX-XXXX" maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} className={field} />
            </label>
          </div>
          <button className="mt-5 w-full rounded-full bg-brand py-3.5 font-display font-bold text-cream transition hover:bg-brand-deep active:scale-[0.99]">{t.verify.check}</button>
        </form>
      </section>
    </>
  );
}

function Valid({ t, holder, serial, code }: { t: ReturnType<typeof getDict>; holder: NonNullable<Awaited<ReturnType<typeof cardHolder>>>; serial: string; code: string }) {
  const confirmed = holder.status === "approved" || holder.status === "card_delivered";
  const committee = t.options.committees[holder.committee]?.name ?? holder.committee;
  return (
    <div className="overflow-hidden rounded-3xl bg-paper ring-2 ring-[#1f8f4e]/40">
      <div className="flex items-center gap-3 bg-[#1f8f4e] px-5 py-4 text-white">
        <BadgeCheck className="size-8 shrink-0" />
        <div>
          <p className="font-display text-xl font-black">{t.verify.validTitle}</p>
          <p className="text-sm text-white/85">{t.verify.validLead}</p>
        </div>
      </div>
      <dl className="divide-y divide-brand/10 px-5">
        <Row label={t.verify.name}>
          <span lang="ar" className="font-display text-lg font-bold">
            {holder.fullName}
          </span>
        </Row>
        <Row label={t.verify.serial}>
          <span dir="ltr" className="font-mono font-bold">
            {serial} · {formatCode(code)}
          </span>
        </Row>
        <Row label={t.verify.committee}>{committee}</Row>
        <Row label={t.verify.membership}>
          {confirmed ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1f8f4e]">
              <BadgeCheck className="size-4" /> {fill(t.verify.confirmed, { season: club.season })}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold text-ochre">
              <Clock3 className="size-4" /> {t.verify.unconfirmed}
            </span>
          )}
        </Row>
      </dl>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <dt className="text-sm text-ink/55">{label}</dt>
      <dd className="text-end text-ink">{children}</dd>
    </div>
  );
}
