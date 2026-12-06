"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, Loader2, RotateCcw, X, ZoomIn } from "lucide-react";
import { departmentCode, feeText, formatPhone } from "@/content/site";
import type { MemberRecord } from "@/lib/registrations";
import { STATUS_LABEL } from "@/lib/member-status";
import { approvePayment, rejectPayment } from "../../actions";
import { PushSetup } from "@/components/push-setup";

const REASONS = ["الصورة غير واضحة", `المبلغ ليس ${feeText}`, "لم يصل التحويل إلى حسابنا", "ليست صورة تحويل"];

function ago(iso: string | null) {
  if (!iso) return "";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "الآن";
  if (m < 60) return `قبل ${m} د`;
  const h = Math.round(m / 60);
  if (h < 24) return `قبل ${h} س`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

export function PaymentsQueue({ queue, recent, ready }: { queue: MemberRecord[]; recent: MemberRecord[]; ready: number }) {
  // ما راجعه القائد يختفي فورًا من القائمة دون انتظار الخادم
  const [done, setDone] = useState<Record<string, "approved" | "rejected">>({});
  const pending = queue.filter((m) => !done[m.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">المدفوعات</h1>
          <p className="mt-1 text-sm text-ink/55">
            {pending.length ? `${pending.length} بانتظار المراجعة · الأقدم أولًا` : "لا شيء بانتظار المراجعة الآن."}
          </p>
        </div>
        {ready > 0 && (
          <Link href="/admin/members?status=approved" className="group inline-flex items-center gap-2 rounded-full bg-[#1f8f4e]/10 px-4 py-2.5 text-sm font-bold text-[#1f8f4e]">
            {ready} جاهز لاستلام البطاقة
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        )}
      </div>

      <PushSetup audience="admin" />

      {pending.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-[1.75rem] border border-dashed border-brand/15 bg-paper/60 px-6 py-14 text-center">
          <CheckCircle2 className="size-10 text-[#1f8f4e]/70" />
          <p className="font-display font-bold text-ink">كل شيء مُراجَع</p>
          <p className="max-w-xs text-sm text-ink/50">عندما يرفع منتسب لقطة التحويل ستظهر هنا، ويصلك إشعار إن فعّلته.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {pending.map((m) => (
            <ProofCard key={m.id} m={m} onDone={(r) => setDone((d) => ({ ...d, [m.id]: r }))} />
          ))}
        </ul>
      )}

      {recent.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold text-ink/60">آخر ما رُوجع</h2>
          <ul className="divide-y divide-brand/8 overflow-hidden rounded-3xl border border-brand/10 bg-paper">
            {recent.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={`size-2 shrink-0 rounded-full ${m.status === "pending" ? "bg-sienna" : "bg-[#1f8f4e]"}`} />
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{m.fullName}</span>
                <span className="shrink-0 text-xs text-ink/45">{m.status === "pending" ? "رُفض" : STATUS_LABEL[m.status]}</span>
                <span className="hidden shrink-0 text-xs text-ink/35 sm:inline">
                  {m.reviewedBy?.split("@")[0]} · {ago(m.reviewedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ProofCard({ m, onDone }: { m: MemberRecord; onDone: (r: "approved" | "rejected") => void }) {
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [zoom, setZoom] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const code = departmentCode(m.department);
  const src = `/admin/proof/${m.id}?v=${encodeURIComponent(m.proofUploadedAt ?? "")}`;

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, result: "approved" | "rejected") =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) onDone(result);
      else setError(r.error ?? "تعذّر الحفظ.");
    });

  return (
    <li className={`overflow-hidden rounded-[1.75rem] bg-paper ring-1 ring-brand/8 transition ${pending ? "opacity-60" : ""}`}>
      <button type="button" onClick={() => setZoom(true)} className="group relative block aspect-[4/3] w-full overflow-hidden bg-night/90" aria-label="تكبير صورة الإثبات">
        <img src={src} alt={`إثبات دفع ${m.fullName}`} loading="lazy" className="h-full w-full object-contain transition group-hover:scale-[1.02]" />
        <span className="absolute end-3 bottom-3 grid size-9 place-items-center rounded-full bg-night/60 text-cream backdrop-blur">
          <ZoomIn className="size-4" />
        </span>
      </button>

      <div className="space-y-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-bold text-ink">
              <span className="truncate">{m.fullName}</span>
              {code && (
                <span dir="ltr" className="shrink-0 rounded-md bg-brand/8 px-1.5 py-px font-mono text-[10px] font-bold text-brand">
                  {code}
                </span>
              )}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink/50">
              <span dir="ltr" className="font-mono">
                #{m.id}
              </span>{" "}
              · <span dir="ltr">{formatPhone(m.phone)}</span>
            </p>
          </div>
          <span className="shrink-0 text-[11px] text-ink/40">{ago(m.proofUploadedAt)}</span>
        </div>

        {m.reviewNote && <p className="rounded-xl bg-sienna/8 px-3 py-2 text-xs text-sienna">رُفض سابقًا: {m.reviewNote}</p>}

        {!rejecting ? (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => act(() => approvePayment(m.id), "approved")}
              className="flex touch-manipulation items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-4 py-3 font-bold text-white transition hover:bg-[#187a41] active:scale-[0.97] disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" strokeWidth={3} />}
              قبول الدفع
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setRejecting(true)}
              className="touch-manipulation rounded-full px-4 py-3 text-sm font-semibold text-sienna ring-1 ring-sienna/25 transition hover:bg-sienna/8 active:scale-[0.97]"
            >
              رفض
            </button>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl bg-parchment/70 p-3">
            <p className="text-xs font-bold text-ink/70">سبب الرفض (يصل للمنتسب)</p>
            <div className="flex flex-wrap gap-1.5">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${reason === r ? "bg-sienna text-cream" : "bg-paper text-ink/70 ring-1 ring-brand/10"}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={120}
              placeholder="أو اكتب سببًا آخر"
              className="block w-full rounded-xl border border-brand/15 bg-paper px-3 py-2.5 text-sm outline-none focus:border-brand/50"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pending || reason.trim().length < 3}
                onClick={() => act(() => rejectPayment(m.id, reason), "rejected")}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-sienna px-4 py-2.5 text-sm font-bold text-cream transition active:scale-[0.97] disabled:opacity-50"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                أعِده للمنتسب
              </button>
              <button type="button" onClick={() => setRejecting(false)} className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink/60 hover:bg-paper">
                إلغاء
              </button>
            </div>
          </div>
        )}
        {error && <p className="text-xs text-sienna">{error}</p>}
      </div>

      {zoom && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] grid place-items-center bg-night/90 p-4 backdrop-blur" onClick={() => setZoom(false)}>
          <img src={src} alt="" className="max-h-full max-w-full rounded-2xl object-contain" />
          <button type="button" aria-label="إغلاق" className="absolute end-4 top-[calc(1rem+env(safe-area-inset-top))] grid size-11 place-items-center rounded-full bg-cream/15 text-cream">
            <X className="size-5" />
          </button>
        </div>
      )}
    </li>
  );
}
