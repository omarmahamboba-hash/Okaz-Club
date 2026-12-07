"use client";

import { useDeferredValue, useMemo, useOptimistic, useState, useTransition } from "react";
import { BadgeCheck, Check, CheckCircle2, ChevronDown, Circle, Copy, Download, ImageIcon, Search, Users, X } from "lucide-react";
import { club, committees, departmentCode, departmentGroups, departments, feeText, formatPhone } from "@/content/site";
import type { MemberRecord, MemberStatus } from "@/lib/registrations";
import { duplicateNames, indexMember, matchMember, type Match } from "@/lib/member-search";

const STATUSES = ["pending", "review", "approved", "card_delivered"] as const;
const STATUS_TONE: Record<MemberStatus, string> = {
  pending: "bg-night/6 text-ink/55",
  review: "bg-gold/25 text-ochre",
  approved: "bg-[#1f8f4e]/12 text-[#1f8f4e]",
  card_delivered: "bg-brand/10 text-brand",
};
import { WhatsAppIcon } from "@/components/brand";
import { markDelivered } from "../../actions";
import { STATUS_LABEL } from "@/lib/member-status";

const OTHER = "__other";
const known = new Set<string>(departments);

const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat("ar-u-nu-latn", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Africa/Nouakchott" }).format(new Date(iso));

export function MembersTable({ members, codes = {}, initialStatus = "" }: { members: MemberRecord[]; codes?: Record<string, string>; initialStatus?: string }) {
  const [q, setQ] = useState("");
  const query = useDeferredValue(q); // الكتابة تبقى سلسة حتى مع قائمة طويلة
  const [dept, setDept] = useState("");
  const [com, setCom] = useState("");
  const [status, setStatus] = useState<"" | MemberStatus>((STATUSES as readonly string[]).includes(initialStatus) ? (initialStatus as MemberStatus) : "");

  // فهرس البحث يُبنى مرة واحدة، والبحث يرتّب الأقرب أولًا
  const docs = useMemo(() => new Map(members.map((m) => [m.id, indexMember(m, codes[m.id])])), [members, codes]);
  const dups = useMemo(() => duplicateNames(members), [members]);
  const { base, matches } = useMemo(() => {
    const matches = new Map<string, Match>();
    const list = members.filter((m) => {
      if (dept && (dept === OTHER ? known.has(m.department) : m.department !== dept)) return false;
      if (com && m.committee !== com) return false;
      const hit = matchMember(docs.get(m.id)!, query);
      if (hit) matches.set(m.id, hit);
      return Boolean(hit);
    });
    if (query.trim()) list.sort((a, b) => matches.get(b.id)!.score - matches.get(a.id)!.score);
    return { base: list, matches };
  }, [members, docs, query, dept, com]);

  const counts = useMemo(
    () => Object.fromEntries([["", base.length], ...STATUSES.map((st) => [st, base.filter((m) => m.status === st).length])]) as Record<"" | MemberStatus, number>,
    [base],
  );
  const filtered = status ? base.filter((m) => m.status === status) : base;
  const hasOthers = members.some((m) => !known.has(m.department));
  const filtering = q || dept || com;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">المنتسبون</h1>
          <p className="mt-1 text-sm text-ink/50">اضغط على الدائرة عند تسليم البطاقة، وعلى الاسم لعرض التفاصيل.</p>
        </div>
        <a
          href="/admin/members/export"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-brand/20 bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand active:scale-[0.98]"
        >
          <Download className="size-4" /> Excel
        </a>
      </div>

      {/* البحث والفلاتر: تبقى في متناول اليد أثناء التمرير */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-5 space-y-2 bg-parchment/95 px-5 py-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
        <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr]">
          <label className="relative">
            <span className="sr-only">بحث</span>
            <Search className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink/40" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم، هاتف، رقم تسلسلي، أو رمز البطاقة" className={`${ctl} pr-11`} />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:contents">
            <select value={dept} onChange={(e) => setDept(e.target.value)} className={ctl} aria-label="التخصص">
              <option value="">كل التخصصات</option>
              {departmentGroups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items
                    .filter((d) => d.name !== "تخصص آخر")
                    .map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.code ? `${d.name} (${d.code})` : d.name}
                      </option>
                    ))}
                  {g.label === "أخرى" && hasOthers && <option value={OTHER}>تخصصات كتبها الطلاب</option>}
                </optgroup>
              ))}
            </select>
            <select value={com} onChange={(e) => setCom(e.target.value)} className={ctl} aria-label="اللجنة">
              <option value="">كل اللجان</option>
              {committees.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none]">
          {([["", "الكل"], ...STATUSES.map((st) => [st, STATUS_LABEL[st]])] as ["" | MemberStatus, string][]).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setStatus(v)}
              aria-pressed={status === v}
              className={`inline-flex shrink-0 touch-manipulation items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition active:scale-95 ${
                status === v ? "bg-night text-cream" : "bg-paper text-ink/65 ring-1 ring-brand/10 hover:text-ink"
              }`}
            >
              {label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${status === v ? "bg-cream/15" : "bg-sand text-brand"}`}>{counts[v]}</span>
            </button>
          ))}
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setDept("");
                setCom("");
              }}
              className="ms-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-sienna hover:bg-sienna/10"
            >
              <X className="size-3.5" /> مسح الفلاتر
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-brand/20 p-10 text-center text-sm text-ink/45">
          {members.length ? "لا نتائج تطابق البحث." : "لا يوجد منتسبون بعد. شارك رابط صفحة الانتساب لتبدأ التسجيلات."}
        </p>
      ) : (
        <ul className="divide-y divide-brand/8 overflow-hidden rounded-3xl border border-brand/10 bg-paper">
          {filtered.map((m) => (
            <MemberRow key={m.id} m={m} cardCode={codes[m.id]} byCode={matches.get(m.id)?.by === "code"} twins={dups.get(m.id)} />
          ))}
        </ul>
      )}
      <p className="text-xs text-ink/40">
        {filtered.length} من {members.length}
      </p>
    </div>
  );
}

function MemberRow({ m, cardCode, byCode, twins }: { m: MemberRecord; cardCode?: string; byCode?: boolean; twins?: string[] }) {
  const [, start] = useTransition();
  // تحديث فوري في الواجهة، ثم الحفظ في الخلفية
  const [status, setStatus] = useOptimistic(m.status);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const delivered = status === "card_delivered";
  const code = departmentCode(m.department);
  const first = m.fullName.trim().split(/\s+/)[0];

  const wa = (text: string) => `https://wa.me/222${m.phone}?text=${encodeURIComponent(text)}`;
  const templates = [
    { label: "بطاقتك جاهزة", text: `السلام عليكم ${first}، بطاقة انتسابك في ${club.name} (رقم ${m.id}) جاهزة للاستلام في الكلية. مرحبًا بك في عكاظ!` },
    { label: "تذكير بالدفع", text: `السلام عليكم ${first}، نذكّرك بإرسال إثبات دفع رسوم الانتساب (${feeText}) مع رقمك ${m.id} لنجهّز بطاقتك. شكرًا لك.` },
  ];

  return (
    <li className={open ? "bg-parchment/40" : ""}>
      <div className="flex items-center gap-3 p-3 sm:gap-4 sm:px-5">
        <button
          type="button"
          onClick={() =>
            start(async () => {
              setStatus(delivered ? "approved" : "card_delivered");
              await markDelivered(m.id, !delivered);
            })
          }
          aria-label={delivered ? "استلم البطاقة — إلغاء" : "تسليم البطاقة"}
          title={delivered ? "استلم البطاقة" : "علّم كمستلم"}
          className={`grid size-11 shrink-0 touch-manipulation place-items-center rounded-full transition active:scale-90 ${delivered ? "text-[#1f8f4e]" : "text-ink/25 hover:text-brand"}`}
        >
          {delivered ? <CheckCircle2 className="size-6" /> : <Circle className="size-6" />}
        </button>

        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-w-0 flex-1 touch-manipulation text-start">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <span className="truncate">{m.fullName}</span>
            {byCode && (
              <span title="رمز البطاقة صحيح" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1f8f4e]/12 px-2 py-px text-[10px] font-bold text-[#1f8f4e]">
                <BadgeCheck className="size-3" /> بطاقة أصلية
              </span>
            )}
            {twins && (
              <span title={`الاسم نفسه مسجّل أيضًا برقم ${twins.join("، ")}`} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/25 px-2 py-px text-[10px] font-bold text-ochre">
                <Users className="size-3" /> اسم مكرر
              </span>
            )}
            {code && (
              <span dir="ltr" className="shrink-0 rounded-md bg-brand/8 px-1.5 py-px font-mono text-[10px] font-bold tracking-wider text-brand">
                {code}
              </span>
            )}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-ink/50">
            <span className={`shrink-0 rounded-full px-2 py-px text-[10px] font-bold ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>
            <span dir="ltr" className="font-mono">
              {m.id}
            </span>
            <span className="truncate">· {m.department}</span>
          </p>
        </button>

        <span className="hidden rounded-full bg-sand px-3 py-1 text-xs font-semibold text-brand lg:inline">{m.committee}</span>
        <a
          href={wa(`السلام عليكم ${first}، معك فريق الانتساب في ${club.name} بخصوص بطاقتك (${m.id}).`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`واتساب ${m.fullName}`}
          className="grid size-11 shrink-0 touch-manipulation place-items-center rounded-full text-[#1f8f4e] transition hover:bg-[#1f8f4e]/10 active:scale-90 sm:hidden"
        >
          <WhatsAppIcon className="size-5" />
        </a>
        <span dir="ltr" className="hidden text-sm font-semibold tabular-nums text-ink/60 sm:inline">
          {formatPhone(m.phone)}
        </span>
        <ChevronDown
          onClick={() => setOpen((o) => !o)}
          className={`hidden size-5 shrink-0 cursor-pointer text-ink/30 transition-transform sm:block ${open ? "rotate-180" : ""}`}
        />
      </div>

      {open && (
        <div className="animate-rise space-y-4 px-4 pb-4 [animation-duration:0.35s] sm:ps-[4.75rem] sm:pe-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
            <Info label="اللجنة">{m.committee}</Info>
            <Info label="التخصص">{m.department}</Info>
            <Info label="المستوى">{m.level}</Info>
            <Info label="تاريخ التسجيل">{fmtDate(m.createdAt)}</Info>
            {cardCode && (
              <Info label="رمز البطاقة">
                <span dir="ltr" className="font-mono font-bold tracking-wider">
                  {cardCode.slice(0, 4)}-{cardCode.slice(4)}
                </span>
              </Info>
            )}
            {twins && <Info label="اسم مكرر مع">{twins.join("، ")}</Info>}
            {m.reviewedBy && <Info label="راجع الدفع">{m.reviewedBy.split("@")[0]}</Info>}
            {m.reviewNote && m.status === "pending" && <Info label="سبب الرفض">{m.reviewNote}</Info>}
            {m.skills && (
              <div className="col-span-2 sm:col-span-4">
                <Info label="المواهب">{m.skills}</Info>
              </div>
            )}
          </dl>
          <div className="flex flex-wrap gap-2">
            {m.hasProof && (
              <a href={`/admin/proof/${m.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full bg-gold/25 px-3.5 py-2 text-xs font-semibold text-ochre transition hover:bg-gold/35 active:scale-95">
                <ImageIcon className="size-3.5" /> صورة الإثبات
              </a>
            )}
            {templates.map((t) => (
              <a
                key={t.label}
                href={wa(t.text)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1f8f4e]/10 px-3.5 py-2 text-xs font-semibold text-[#1f8f4e] transition hover:bg-[#1f8f4e]/15 active:scale-95"
              >
                <WhatsAppIcon className="size-4" /> {t.label}
              </a>
            ))}
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(m.phone);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {}
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3.5 py-2 text-xs font-semibold text-ink/70 ring-1 ring-brand/10 transition hover:text-ink active:scale-95"
            >
              {copied ? <Check className="size-3.5 text-[#1f8f4e]" /> : <Copy className="size-3.5" />}
              <span dir="ltr" className="tabular-nums">
                {formatPhone(m.phone)}
              </span>
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold text-ink/40">{label}</dt>
      <dd className="mt-0.5 text-ink/80">{children}</dd>
    </div>
  );
}

const ctl = "block w-full rounded-2xl border border-brand/15 bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-gold/20";
