"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, Check, CheckCircle2, Clock3, Hourglass, ImagePlus, Loader2, PartyPopper, RefreshCw } from "lucide-react";
import { club, contacts, whatsappLink } from "@/content/site";
import { feeText, fill } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import type { Member } from "@/lib/membership";
import { WhatsAppIcon } from "@/components/brand";
import { PushSetup } from "@/components/push-setup";
import { fetchProgress, uploadProof, type ProgressResult } from "./actions";
import { FeeBox } from "./fee-box";

type Progress = Extract<ProgressResult, { ok: true }>["progress"];
export type Status = Progress["status"];

const PHASES = ["pay", "review", "collect"] as const;
const phaseOf = (s: Status) => (s === "pending" ? 0 : s === "review" ? 1 : 2);

/** تصغير لقطة الشاشة في الهاتف قبل رفعها: أسرع على الإنترنت الضعيف */
async function compress(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export function MembershipProgress({ member, onStatus, onCode }: { member: Member; onStatus?: (s: Status) => void; onCode?: (code: string) => void }) {
  const { lang, t } = useI18n();
  const token = member.token;
  // في مرجع: لا نعيد جلب الحالة كلما تغيّرت الدالة
  const codeRef = useRef({ code: member.code, onCode });
  useEffect(() => {
    codeRef.current = { code: member.code, onCode };
  });
  const [progress, setProgress] = useState<Progress | null>(null);
  const [problem, setProblem] = useState<string | null>(token ? null : "legacy");

  // البطاقة فوقنا تحتاج الحالة: لتُختم حين يُقبل الدفع
  const status = progress?.status ?? (token ? undefined : member.memberStatus);
  useEffect(() => {
    if (status) onStatus?.(status);
  }, [status, onStatus]);

  const refresh = useCallback(async () => {
    if (!token) return;
    const r = await fetchProgress(member.id, token);
    if (r.ok) {
      setProgress(r.progress);
      setProblem(null);
      if (r.code && r.code !== codeRef.current.code) codeRef.current.onCode?.(r.code);
    } else if (r.gone) setProblem("gone");
  }, [member.id, token]);

  // التحديث عند العودة للصفحة، وكل 30 ثانية أثناء انتظار المراجعة
  useEffect(() => {
    refresh();
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);
  useEffect(() => {
    if (progress?.status !== "review") return;
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), 30_000);
    return () => clearInterval(t);
  }, [progress?.status, refresh]);

  const help = whatsappLink(contacts[0].wa, fill(t.progress.helpMessage, { id: member.id, name: member.fullName }));

  // بطاقة استُرجعت على جهاز آخر: نعرض الحالة كما هي، والإثبات يُرفع من جهاز التسجيل أو عبر الفريق
  if (problem === "legacy" && member.memberStatus) {
    const s = member.memberStatus;
    return (
      <div className="space-y-3 rounded-3xl border border-brand/10 bg-paper p-5">
        {s === "approved" || s === "card_delivered" ? (
          <Headline icon={<PartyPopper className="size-6" />} tone="green" title={s === "approved" ? t.progress.approvedTitle : t.progress.deliveredTitle}>
            {s === "approved" ? <>{t.progress.approvedText} <b dir="ltr">{member.id}</b>.</> : fill(t.progress.deliveredText, { season: club.season })}
          </Headline>
        ) : s === "review" ? (
          <Headline icon={<Hourglass className="size-6" />} tone="gold" title={t.progress.reviewTitle}>
            {t.progress.reviewText}
          </Headline>
        ) : (
          <>
            <Headline icon={<Clock3 className="size-6" />} tone="gold" title={t.progress.pendingTitle}>
              {t.progress.pendingText} <b dir="ltr">{member.id}</b>.
            </Headline>
            <FeeBox compact />
            <p className="text-xs leading-6 text-ink/55">{t.result.otherDevice}</p>
          </>
        )}
        <a href={help} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] py-3 font-bold text-white">
          <WhatsAppIcon className="size-5" /> {t.progress.contactTeam}
        </a>
      </div>
    );
  }

  if (problem) {
    return (
      <div className="space-y-3 rounded-3xl border border-brand/10 bg-paper p-5">
        <p className="text-sm leading-7 text-ink/70">
          {fill(t.progress.legacy, { fee: feeText(lang) })} <b dir="ltr">{member.id}</b>.
        </p>
        <FeeBox compact />
        <a href={help} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] py-3 font-bold text-white">
          <WhatsAppIcon className="size-5" /> {t.progress.contactTeam}
        </a>
      </div>
    );
  }

  if (!progress) return <div className="h-48 animate-pulse rounded-3xl bg-parchment/70" aria-label={t.progress.loading} />;

  const phase = phaseOf(progress.status);

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-brand/10 bg-paper" aria-label={t.progress.label}>
      {/* شريط المراحل */}
      <ol className="flex items-center gap-2 border-b border-brand/8 bg-parchment/50 px-4 py-3.5">
        {PHASES.map((p, i) => {
          const done = i < phase || progress.status === "card_delivered";
          const current = i === phase && progress.status !== "card_delivered";
          return (
            <li key={p} className="flex flex-1 items-center gap-2">
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                  done ? "bg-[#1f8f4e] text-white" : current ? "bg-brand text-cream ring-4 ring-brand/15" : "bg-sand text-ink/40"
                }`}
              >
                {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-xs font-bold ${done || current ? "text-ink" : "text-ink/40"}`}>{t.progress.phases[i]}</span>
              {i < PHASES.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${i < phase ? "bg-[#1f8f4e]" : "bg-sand"}`} />}
            </li>
          );
        })}
      </ol>

      <div className="space-y-4 p-4 sm:p-5">
        {progress.status === "pending" && (
          <PayStep member={member} token={token!} note={progress.reviewNote} onUploaded={setProgress} />
        )}

        {progress.status === "review" && (
          <>
            <Headline icon={<Hourglass className="size-6" />} tone="gold" title={t.progress.reviewTitle}>
              {t.progress.reviewText}
            </Headline>
            <PushSetup audience={{ id: member.id, token: token! }} />
            <button type="button" onClick={refresh} className="mx-auto flex items-center gap-1.5 text-xs font-semibold text-ink/50 hover:text-brand">
              <RefreshCw className="size-3.5" /> {t.progress.refresh}
            </button>
          </>
        )}

        {progress.status === "approved" && (
          <>
            <Headline icon={<PartyPopper className="size-6" />} tone="green" title={t.progress.approvedTitle}>
              {t.progress.approvedText} <b dir="ltr">{member.id}</b>.
            </Headline>
            <a href={help} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] py-3 font-bold text-white active:scale-[0.98]">
              <WhatsAppIcon className="size-5" /> {t.progress.arrange}
            </a>
          </>
        )}

        {progress.status === "card_delivered" && (
          <Headline icon={<CheckCircle2 className="size-6" />} tone="green" title={t.progress.deliveredTitle}>
            {fill(t.progress.deliveredText, { season: club.season })}
          </Headline>
        )}
      </div>
    </section>
  );
}

function PayStep({ member, token, note, onUploaded }: { member: Member; token: string; note: string | null; onUploaded: (p: Progress) => void }) {
  const { lang, t } = useI18n();
  const errorText = (k: string) => (t.errors as Record<string, string>)[k] ?? k;
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError(t.errors.proof_not_image);
    const small = await compress(f);
    setFile(small);
    setPreview(URL.createObjectURL(small));
  }

  async function send() {
    if (!file) return;
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.set("id", member.id);
    fd.set("token", token);
    fd.set("proof", new File([file], "proof.jpg", { type: file.type || "image/jpeg" }));
    const r = await uploadProof(fd).catch(() => null);
    setBusy(false);
    if (r?.ok) onUploaded(r.progress);
    else setError(r && !r.ok ? errorText(r.error) : t.errors.proof_network);
  }

  return (
    <div className="space-y-4">
      {note && (
        <div role="alert" className="overflow-hidden rounded-2xl ring-1 ring-sienna/30">
          <p className="flex items-center gap-2 bg-sienna px-4 py-2.5 font-display font-bold text-cream">
            <AlertCircle className="size-5 shrink-0" /> {t.progress.rejectedTitle}
          </p>
          <div className="space-y-1.5 bg-sienna/8 px-4 py-3 text-sm leading-7">
            <p className="text-ink/60">{t.progress.rejectedLead}</p>
            <p className="rounded-xl bg-paper px-3 py-2 font-semibold text-ink">
              «<bdi>{note}</bdi>»
            </p>
            <p className="font-semibold text-brand-deep">{t.progress.rejectedFix}</p>
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-bold text-ink">{fill(t.progress.payStep, { fee: feeText(lang) })}</p>
        <FeeBox compact />
      </div>

      <div>
        <p className="mb-2 text-sm font-bold text-ink">{t.progress.uploadStep}</p>
        <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        {preview ? (
          <div className="flex items-center gap-3 rounded-2xl bg-parchment/70 p-2.5">
            <img src={preview} alt={t.progress.previewAlt} className="size-20 shrink-0 rounded-xl object-cover ring-1 ring-brand/10" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{t.progress.imageReady}</p>
              <button type="button" onClick={() => input.current?.click()} className="mt-1 text-xs font-semibold text-brand">
                {t.progress.changeImage}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex w-full touch-manipulation flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-brand/25 bg-parchment/40 px-4 py-6 text-center transition hover:border-brand/50 hover:bg-parchment active:scale-[0.99]"
          >
            <span className="grid size-12 place-items-center rounded-full bg-brand/10 text-brand">
              <ImagePlus className="size-6" />
            </span>
            <span className="font-bold text-ink">{t.progress.pickImage}</span>
            <span className="flex items-center gap-1 text-xs text-ink/50">
              <Camera className="size-3.5" /> {t.progress.pickHint}
            </span>
          </button>
        )}
      </div>

      {error && <p className="text-sm text-sienna">{error}</p>}

      <button
        type="button"
        onClick={send}
        disabled={!file || busy}
        className="flex w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-brand py-3.5 font-display font-bold text-cream shadow-[0_14px_30px_-16px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
      >
        {busy ? <Loader2 className="size-5 animate-spin" /> : <Clock3 className="size-5" />}
        {busy ? t.progress.sendingProof : t.progress.sendProof}
      </button>
    </div>
  );
}

function Headline({ icon, title, tone, children }: { icon: React.ReactNode; title: string; tone: "green" | "gold"; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tone === "green" ? "bg-[#1f8f4e]/12 text-[#1f8f4e]" : "bg-gold/25 text-ochre"}`}>{icon}</span>
      <div>
        <p className="font-display text-lg font-bold text-ink">{title}</p>
        <p className="mt-1 text-sm leading-7 text-ink/65">{children}</p>
      </div>
    </div>
  );
}
