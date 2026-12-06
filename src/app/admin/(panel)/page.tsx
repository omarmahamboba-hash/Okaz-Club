import Link from "next/link";
import { ArrowLeft, CalendarClock, Download, Megaphone, Pin, Plus, UserPlus, Users } from "lucide-react";
import { committees, departmentCode, departmentGroups } from "@/content/site";
import { requireAdmin } from "@/lib/auth";
import { listMembers, type MemberRecord } from "@/lib/registrations";
import { listAnnouncements } from "@/lib/announcements-store";
import { KINDS, fmtFull, isVisible, sortForDisplay, type Announcement } from "@/lib/announcements";
import { DuneLines } from "@/components/brand";
import { PushSetup } from "@/components/push-setup";
import { getSettings } from "@/lib/settings";
import { CounterToggle } from "./counter-toggle";

const DAY = 86_400_000;
const dayKey = (d: Date | string) => new Date(d).toISOString().slice(0, 10);

function greeting() {
  const h = new Date().getUTCHours(); // توقيت نواكشوط = UTC
  if (h < 5) return "ليلة سعيدة";
  if (h < 12) return "صباح الخير";
  return "مساء الخير";
}

const fullDate = () =>
  new Intl.DateTimeFormat("ar-u-nu-latn", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nouakchott" }).format(new Date());

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "الآن";
  if (m < 60) return `قبل ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} س`;
  const d = Math.round(h / 24);
  return d === 1 ? "أمس" : `قبل ${d} أيام`;
}

function analyse(members: MemberRecord[]) {
  const now = Date.now();
  const today = dayKey(new Date());
  const days = Array.from({ length: 14 }, (_, i) => dayKey(new Date(now - (13 - i) * DAY)));
  const perDay = new Map(days.map((d) => [d, 0]));
  for (const m of members) {
    const k = dayKey(m.createdAt);
    if (perDay.has(k)) perDay.set(k, perDay.get(k)! + 1);
  }
  const count = (key: (m: MemberRecord) => string) => {
    const map = new Map<string, number>();
    for (const m of members) map.set(key(m), (map.get(key(m)) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };
  const delivered = members.filter((m) => m.status === "card_delivered").length;
  return {
    total: members.length,
    today: members.filter((m) => dayKey(m.createdAt) === today).length,
    week: members.filter((m) => now - new Date(m.createdAt).getTime() < 7 * DAY).length,
    delivered,
    review: members.filter((m) => m.status === "review").length,
    approved: members.filter((m) => m.status === "approved").length,
    trend: days.map((d) => ({ day: d, n: perDay.get(d)! })),
    byDept: count((m) => m.department),
    byCommittee: count((m) => m.committee),
    recent: [...members].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
  };
}

const groupOf = (dept: string) => departmentGroups.find((g) => g.items.some((i) => i.name === dept))?.label ?? "";

export default async function DashboardPage() {
  // التحقق قبل أي قراءة: التخطيط لا يُعاد تنفيذه عند التنقل داخل اللوحة
  const admin = await requireAdmin();
  const [members, announcements, settings] = await Promise.all([
    listMembers().catch(() => null),
    listAnnouncements().catch(() => null),
    getSettings(),
  ]);
  if (!members) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;

  const s = analyse(members);
  const live = sortForDisplay((announcements ?? []).filter((a) => isVisible(a))).slice(0, 4);
  const firstName = (admin?.name ?? "").split(" ")[0];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* الترحيب + الرقم الأهم */}
      <section className="grain relative overflow-hidden rounded-[2rem] bg-night p-6 text-cream sm:p-8">
        <DuneLines className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-clay/30" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs text-cream/50">{fullDate()}</p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {greeting()}
              {firstName && <span className="text-gold">، {firstName}</span>}
            </h1>
            <p className="mt-2 text-sm text-cream/60">
              {s.today > 0 ? `انضم اليوم ${s.today} ${s.today === 1 ? "منتسب جديد" : "منتسبين جدد"}.` : "لا تسجيلات جديدة اليوم بعد."}
            </p>
          </div>
          <div className="flex items-end gap-5">
            <div className="text-end">
              <p className="text-xs text-cream/50">إجمالي المنتسبين</p>
              <p className="font-display text-6xl font-black leading-none text-gold tabular-nums sm:text-7xl">{s.total}</p>
            </div>
            <Trend data={s.trend} />
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <Quick href="/admin/announcements?new=1" icon={<Plus className="size-4" />} primary>
            إعلان جديد
          </Quick>
          <Quick href="/admin/members" icon={<Users className="size-4" />}>
            المنتسبون
          </Quick>
          <a href="/admin/members/export" className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-4 py-2.5 text-sm font-semibold text-cream ring-1 ring-cream/15 transition hover:bg-cream/15 active:scale-[0.97]">
            <Download className="size-4" /> Excel
          </a>
        </div>
      </section>

      <PushSetup audience="admin" compact />

      {/* مؤشرات */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="اليوم" value={s.today} />
        <Kpi label="إثباتات للمراجعة" value={s.review} tone="sienna" href="/admin/payments" />
        <Kpi label="جاهز للاستلام" value={s.approved} href="/admin/members?status=approved" />
        <Kpi label="استلموا البطاقة" value={s.delivered} sub={s.total ? `${Math.round((s.delivered / s.total) * 100)}%` : undefined} href="/admin/members?status=card_delivered" />
      </dl>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-6">
        {/* التخصصات */}
        <Panel title="حسب التخصص" hint={`${s.byDept.length} تخصصات`}>
          {s.byDept.length === 0 ? (
            <Empty>ستظهر التخصصات مع أول تسجيل.</Empty>
          ) : (
            <ul className="space-y-3.5">
              {s.byDept.slice(0, 8).map(([name, n]) => (
                <Bar key={name} value={n} max={s.byDept[0][1]} total={s.total}>
                  <Code name={name} />
                  <span className="truncate">{name}</span>
                  <span className="hidden text-[11px] text-ink/35 sm:inline">{groupOf(name)}</span>
                </Bar>
              ))}
            </ul>
          )}
        </Panel>

        {/* اللجان */}
        <Panel title="حسب اللجنة">
          {s.byCommittee.length === 0 ? (
            <Empty>لا بيانات بعد.</Empty>
          ) : (
            <ul className="space-y-3.5">
              {committees.map((c) => {
                const n = s.byCommittee.find(([k]) => k === c.name)?.[1] ?? 0;
                return (
                  <Bar key={c.name} value={n} max={s.byCommittee[0][1]} total={s.total} tone="gold">
                    <span className="truncate">{c.name.replace(/^اللجنة |^لجنة /, "")}</span>
                  </Bar>
                );
              })}
            </ul>
          )}
        </Panel>

        {/* آخر التسجيلات */}
        <Panel title="آخر التسجيلات" action={{ href: "/admin/members", label: "الكل" }}>
          {s.recent.length === 0 ? (
            <Empty icon={<UserPlus className="size-5" />}>شارك رابط الانتساب لتبدأ التسجيلات.</Empty>
          ) : (
            <ul className="-mx-2 divide-y divide-brand/5">
              {s.recent.map((m) => (
                <li key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-parchment font-display text-sm font-bold text-brand">
                    {m.fullName.trim().charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{m.fullName}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink/45">
                      <Code name={m.department} small />
                      <span className="truncate">{m.level}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-end">
                    <p dir="ltr" className="font-mono text-xs font-semibold text-ink/60">
                      #{m.id}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink/35">{ago(m.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* الإعلانات المعروضة */}
        <Panel title="معروض الآن في الموقع" action={{ href: "/admin/announcements", label: "إدارة" }}>
          {live.length === 0 ? (
            <Empty icon={<Megaphone className="size-5" />}>لا إعلانات منشورة حاليًا.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {live.map((a) => (
                <LiveItem key={a.id} a={a} />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <CounterToggle initial={settings.showMemberCounter} count={members.length} />
    </div>
  );
}

/* ---------- أجزاء ---------- */

function Trend({ data }: { data: { day: string; n: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div className="hidden h-16 items-end gap-[3px] sm:flex" aria-label="التسجيلات خلال 14 يومًا" role="img">
      {data.map((d, i) => (
        <span
          key={d.day}
          title={`${d.day}: ${d.n}`}
          className={`w-2 rounded-full ${i === data.length - 1 ? "bg-gold" : "bg-paper/25"}`}
          style={{ height: `${Math.max(8, (d.n / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

function Quick({ href, icon, children, primary }: { href: string; icon: React.ReactNode; children: React.ReactNode; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition active:scale-[0.97] ${
        primary ? "bg-gold text-night hover:bg-gold-soft" : "bg-cream/10 text-cream ring-1 ring-cream/15 hover:bg-cream/15"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}

function Kpi({ label, value, sub, tone, href }: { label: string; value: number; sub?: string; tone?: "sienna"; href?: string }) {
  const body = (
    <>
      <dt className="text-xs font-semibold text-ink/50">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-2">
        <span className={`font-display text-3xl font-black tabular-nums ${tone === "sienna" ? "text-sienna" : "text-brand"}`}>{value}</span>
        {sub && <span className="text-xs font-semibold text-ink/40 tabular-nums">{sub}</span>}
      </dd>
      {href && <ArrowLeft className="absolute top-4 end-4 size-4 text-ink/25 transition group-hover:-translate-x-0.5 group-hover:text-brand" />}
    </>
  );
  const cls = "group relative block rounded-3xl bg-paper p-4 ring-1 ring-brand/5 sm:p-5";
  return href ? (
    <Link href={href} className={`${cls} transition hover:ring-brand/20 active:scale-[0.98]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Panel({ title, hint, action, children }: { title: string; hint?: string; action?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="rounded-[1.75rem] bg-paper p-5 ring-1 ring-brand/5 sm:p-6">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display font-bold text-ink">{title}</h2>
        {hint && <span className="text-xs text-ink/40">{hint}</span>}
        {action && (
          <Link href={action.href} className="group inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-deep">
            {action.label}
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

function Bar({ value, max, total, tone, children }: { value: number; max: number; total: number; tone?: "gold"; children: React.ReactNode }) {
  return (
    <li>
      <div className="mb-1.5 flex items-center gap-2 text-sm text-ink/80">
        {children}
        <span className="ms-auto shrink-0 font-semibold tabular-nums text-ink">{value}</span>
        <span className="w-9 shrink-0 text-end text-[11px] tabular-nums text-ink/35">{total ? Math.round((value / total) * 100) : 0}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-parchment">
        <div className={`h-full rounded-full ${tone === "gold" ? "bg-gold" : "bg-brand"}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </div>
    </li>
  );
}

/** شارة الاختصار: ARA، FRA، ANG… */
function Code({ name, small }: { name: string; small?: boolean }) {
  const code = departmentCode(name);
  if (!code) return null;
  return (
    <span
      dir="ltr"
      className={`shrink-0 rounded-md bg-brand/8 font-mono font-bold tracking-wider text-brand ${small ? "px-1 py-px text-[10px]" : "px-1.5 py-0.5 text-[11px]"}`}
    >
      {code}
    </span>
  );
}

function LiveItem({ a }: { a: Announcement }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl bg-parchment/60 p-3">
      <span className="mt-0.5 rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-brand/10">{KINDS[a.kind].label}</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink">
          {a.pinned && <Pin className="size-3.5 shrink-0 text-gold" />}
          <span className="truncate">{a.title}</span>
        </p>
        {a.startsAt && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink/45">
            <CalendarClock className="size-3.5" />
            {fmtFull(a.startsAt)}
          </p>
        )}
      </div>
    </li>
  );
}

function Empty({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-brand/15 py-8 text-center text-sm text-ink/45">
      {icon}
      {children}
    </div>
  );
}
