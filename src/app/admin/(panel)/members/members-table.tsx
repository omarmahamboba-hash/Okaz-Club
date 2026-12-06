"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { CheckCircle2, Circle, Download, Search } from "lucide-react";
import { committees, departmentCode, departmentGroups } from "@/content/site";
import type { MemberRecord } from "@/lib/registrations";
import { WhatsAppIcon } from "@/components/brand";
import { updateMemberStatus } from "../../actions";

const today = () => new Date().toISOString().slice(0, 10);

export function MembersTable({ members }: { members: MemberRecord[] }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [com, setCom] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return members.filter(
      (m) =>
        (!query || m.fullName.toLowerCase().includes(query) || m.phone.includes(query) || m.id.toLowerCase().includes(query)) &&
        (!dept || m.department === dept) &&
        (!com || m.committee === com) &&
        (!status || m.status === status),
    );
  }, [members, q, dept, com, status]);

  const stats = useMemo(() => {
    const d = today();
    return {
      total: members.length,
      today: members.filter((m) => m.createdAt.slice(0, 10) === d).length,
      delivered: members.filter((m) => m.status === "card_delivered").length,
    };
  }, [members]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-ink">المنتسبون</h1>
        <a
          href="/admin/members/export"
          className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-paper px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand active:scale-[0.98]"
        >
          <Download className="size-4" /> تصدير Excel
        </a>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        {[
          { label: "الإجمالي", value: stats.total },
          { label: "اليوم", value: stats.today },
          { label: "استلموا البطاقة", value: stats.delivered },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl bg-paper p-5">
            <dt className="text-xs font-semibold text-ink/50">{s.label}</dt>
            <dd className="mt-1 font-display text-3xl font-black text-brand tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <label className="relative">
          <span className="sr-only">بحث</span>
          <Search className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم، رقم هاتف، أو رقم انتساب" className={`${ctl} pr-11`} />
        </label>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={ctl} aria-label="التخصص">
          <option value="">كل التخصصات</option>
          {departmentGroups.map((g) => (
            <optgroup key={g.label} label={g.label}>
              {g.items.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.code ? `${d.name} (${d.code})` : d.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select value={com} onChange={(e) => setCom(e.target.value)} className={ctl} aria-label="اللجنة">
          <option value="">كل اللجان</option>
          {committees.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={ctl} aria-label="البطاقة">
          <option value="">كل الحالات</option>
          <option value="pending">لم يستلم</option>
          <option value="card_delivered">استلم</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-brand/20 p-10 text-center text-sm text-ink/45">
          {members.length ? "لا نتائج." : "لا يوجد منتسبون بعد."}
        </p>
      ) : (
        <ul className="divide-y divide-brand/8 overflow-hidden rounded-3xl border border-brand/10 bg-paper">
          {filtered.map((m) => (
            <MemberRow key={m.id} m={m} />
          ))}
        </ul>
      )}
      <p className="text-xs text-ink/40">
        {filtered.length} من {members.length}
      </p>
    </div>
  );
}

function MemberRow({ m }: { m: MemberRecord }) {
  const [, start] = useTransition();
  // تحديث فوري في الواجهة، ثم الحفظ في الخلفية
  const [status, setStatus] = useOptimistic(m.status);
  const delivered = status === "card_delivered";
  const code = departmentCode(m.department);
  const msg = encodeURIComponent(`السلام عليكم ${m.fullName}، معك فريق الانتساب في نادي عكاظ الثقافي بخصوص بطاقتك (${m.id}).`);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-5">
      <button
        type="button"
        onClick={() =>
          start(async () => {
            const next = delivered ? "pending" : "card_delivered";
            setStatus(next);
            await updateMemberStatus(m.id, next);
          })
        }
        aria-label={delivered ? "استلم البطاقة — إلغاء" : "تسليم البطاقة"}
        title={delivered ? "استلم البطاقة" : "علّم كمستلم"}
        className={`grid size-10 shrink-0 touch-manipulation place-items-center rounded-full transition active:scale-90 ${delivered ? "text-[#1f8f4e]" : "text-ink/25 hover:text-brand"}`}
      >
        {delivered ? <CheckCircle2 className="size-6" /> : <Circle className="size-6" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <span className="truncate">{m.fullName}</span>
          {code && (
            <span dir="ltr" className="shrink-0 rounded-md bg-brand/8 px-1.5 py-px font-mono text-[10px] font-bold tracking-wider text-brand">
              {code}
            </span>
          )}
        </p>
        <p className="truncate text-xs text-ink/50">
          <span dir="ltr" className="font-mono">
            {m.id}
          </span>{" "}
          · {m.department} · {m.level}
        </p>
      </div>
      <span className="hidden rounded-full bg-sand px-3 py-1 text-xs font-semibold text-brand md:inline">{m.committee}</span>
      <a
        href={`https://wa.me/222${m.phone}?text=${msg}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink/70 tabular-nums transition hover:bg-[#1f8f4e]/10 hover:text-[#1f8f4e]"
        dir="ltr"
      >
        {m.phone}
        <WhatsAppIcon className="size-4" />
      </a>
    </li>
  );
}

const ctl = "block w-full rounded-2xl border border-brand/15 bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-gold/20";
