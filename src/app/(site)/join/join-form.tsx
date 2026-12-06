"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Check, Download, Loader2, UserPlus } from "lucide-react";
import { joinClub } from "./actions";
import { club, committees, contacts, departments, levels, whatsappLink } from "@/content/site";
import { membershipSchema, type FieldErrors, type JoinState, type Member } from "@/lib/membership";
import { Mark, WhatsAppIcon } from "@/components/brand";

const STORAGE_KEY = "okaz:member";
const initial: JoinState = { status: "idle" };
type Field = keyof FieldErrors;

export function JoinForm() {
  const [member, setMember] = useState<Member | null>(null);
  const [round, setRound] = useState(0);
  const [ready, setReady] = useState(false);

  // من سجّل من هذا الجهاز يرى بطاقته مباشرة
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setMember(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  if (!ready) return <div className="min-h-[40rem] rounded-[2rem] bg-parchment/50" aria-hidden />;

  if (member) {
    return (
      <MemberCard
        member={member}
        onAnother={() => {
          localStorage.removeItem(STORAGE_KEY);
          setMember(null);
          setRound((r) => r + 1);
        }}
      />
    );
  }

  return (
    <FormInner
      key={round}
      onSuccess={(m) => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
        } catch {}
        setMember(m);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  );
}

function FormInner({ onSuccess }: { onSuccess: (m: Member) => void }) {
  const [state, action, pending] = useActionState(joinClub, initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const params = useSearchParams();
  const alertRef = useRef<HTMLDivElement>(null);

  const requested = params.get("committee");
  const preselected = committees.some((c) => c.name === requested) ? requested! : committees[0].name;

  useEffect(() => {
    if (state.status === "success") onSuccess(state.member);
    if (state.status === "error") {
      setErrors(state.fieldErrors ?? {});
      const first = state.fieldErrors && Object.keys(state.fieldErrors)[0];
      if (first) document.getElementById(first)?.focus();
      else alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state, onSuccess]);

  function validate(name: Field, value: string) {
    const r = membershipSchema.shape[name].safeParse(value);
    setErrors((e) => ({ ...e, [name]: r.success ? undefined : r.error.issues[0]?.message }));
  }
  const isField = (n: string): n is Field => n in membershipSchema.shape;
  const onBlur = (e: React.FocusEvent<HTMLFormElement>) => {
    const t = e.target as unknown as HTMLInputElement;
    if (isField(t.name) && t.value) validate(t.name, t.value);
  };
  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const t = e.target as HTMLInputElement;
    if (isField(t.name) && errors[t.name]) validate(t.name, t.value);
  };

  const err = state.status === "error" ? state : null;
  const v = err?.values ?? {};
  const hasFieldErrors = Object.values(errors).some(Boolean);

  return (
    <div className="rounded-[2rem] border border-brand/10 bg-paper p-6 shadow-[0_30px_80px_-40px_rgb(71_35_25/0.45)] sm:p-9">
      {err && !hasFieldErrors && (
        <div ref={alertRef} role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-sienna/25 bg-sienna/10 p-4 text-sm text-brand-deep">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <p>{err.message}</p>
        </div>
      )}

      <form action={action} key={JSON.stringify(v)} noValidate onBlur={onBlur} onChange={onChange} className="space-y-6">
        <Field label="الاسم الكامل" name="fullName" error={errors.fullName}>
          <input id="fullName" name="fullName" type="text" autoComplete="name" required maxLength={80} defaultValue={v.fullName} placeholder="الاسم واللقب" className={inputCls(errors.fullName)} aria-invalid={!!errors.fullName} />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="التخصص" name="department" error={errors.department}>
            <select id="department" name="department" required defaultValue={v.department ?? ""} className={inputCls(errors.department)} aria-invalid={!!errors.department}>
              <option value="" disabled>
                اختر
              </option>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Field label="المستوى" name="level" error={errors.level}>
            <select id="level" name="level" required defaultValue={v.level ?? ""} className={inputCls(errors.level)} aria-invalid={!!errors.level}>
              <option value="" disabled>
                اختر
              </option>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="واتساب" name="phone" error={errors.phone}>
          <div className="relative">
            <WhatsAppIcon className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-[#1f8f4e]" />
            <input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required dir="ltr" defaultValue={v.phone} placeholder="41 23 45 67" className={`${inputCls(errors.phone)} pr-12 text-right tabular-nums`} aria-invalid={!!errors.phone} />
          </div>
        </Field>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-ink">اللجنة</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {committees.map((c) => (
              <label
                key={c.name}
                className="relative flex cursor-pointer items-center gap-3 rounded-2xl border border-brand/12 bg-parchment/50 px-4 py-3.5 transition hover:border-brand/30 active:scale-[0.99] has-[:checked]:border-brand has-[:checked]:bg-sand/70 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay"
              >
                <input type="radio" name="committee" value={c.name} defaultChecked={(v.committee ?? preselected) === c.name} className="peer sr-only" />
                <span className="grid size-5 shrink-0 place-items-center rounded-full border border-brand/30 bg-paper transition peer-checked:border-brand peer-checked:bg-brand">
                  <Check className="size-3 text-paper" strokeWidth={3} />
                </span>
                <span className="text-sm font-semibold text-ink">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="مواهبك" name="skills" error={errors.skills} optional>
          <textarea id="skills" name="skills" rows={2} maxLength={300} defaultValue={v.skills} placeholder="الشعر، الإلقاء، التصميم، التصوير…" className={`${inputCls(errors.skills)} resize-none`} />
        </Field>

        {/* فخ الروبوتات */}
        <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="group flex w-full items-center justify-center gap-3 rounded-full bg-brand px-6 py-4 font-display text-base font-bold text-paper shadow-[0_18px_40px_-18px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" aria-label="جارٍ الإرسال" />
          ) : (
            <>
              أرسل طلب الانتساب
              <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}

function inputCls(error?: string) {
  return `block w-full rounded-2xl border bg-parchment/40 px-4 py-3.5 text-[0.95rem] text-ink placeholder:text-ink/35 outline-none transition focus:bg-paper focus:ring-4 ${
    error ? "border-sienna focus:border-sienna focus:ring-sienna/15" : "border-brand/15 focus:border-brand/60 focus:ring-gold/25"
  }`;
}

function Field({ label, name, optional, error, children }: { label: string; name: string; optional?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 flex items-baseline gap-1.5 text-sm font-semibold text-ink">
        {label}
        {optional && <span className="text-xs font-normal text-ink/40">اختياري</span>}
      </label>
      {children}
      <p className={`overflow-hidden text-xs text-sienna transition-all ${error ? "mt-1.5 max-h-10" : "max-h-0"}`} role={error ? "alert" : undefined}>
        {error}
      </p>
    </div>
  );
}

function MemberCard({ member, onAnother }: { member: Member; onAnother: () => void }) {
  const cardRef = useRef<HTMLElement>(null);
  const [saving, setSaving] = useState(false);

  const message = [
    `السلام عليكم فريق ${club.name}`,
    "أرغب في تأكيد انتسابي:",
    `• رقم الانتساب: ${member.id}`,
    `• الاسم: ${member.fullName}`,
    `• التخصص: ${member.department} — ${member.level}`,
    `• اللجنة: ${member.committee}`,
  ].join("\n");

  async function download() {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const a = document.createElement("a");
      a.href = url;
      a.download = `okaz-${member.id}.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-rise space-y-5">
      <article
        ref={cardRef}
        aria-label="بطاقة الانتساب الرقمية"
        className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-brand via-brand-deep to-umber p-7 text-paper shadow-[0_40px_80px_-40px_rgb(71_35_25/0.9)] sm:p-9"
      >
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-gold/15 blur-3xl" />
        <svg aria-hidden viewBox="0 0 400 160" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-gold/20" fill="none">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M0 ${50 + i * 16} C 110 ${18 + i * 16}, 250 ${92 + i * 14}, 400 ${40 + i * 16}`} stroke="currentColor" />
          ))}
        </svg>

        <header className="relative flex items-start justify-between gap-4 border-b border-paper/15 pb-5">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full bg-paper ring-2 ring-gold/60">
              <Mark className="h-8 w-auto" />
            </span>
            <div>
              <p className="font-display font-bold whitespace-nowrap text-gold">بطاقة انتساب</p>
              <p className="text-xs text-paper/70">{club.name}</p>
            </div>
          </div>
          <span dir="ltr" className="shrink-0 rounded-lg border border-gold/40 bg-paper/10 px-2.5 py-1 font-mono text-xs font-bold tracking-wider whitespace-nowrap text-gold sm:px-3 sm:text-sm">
            {member.id}
          </span>
        </header>

        <dl className="relative mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-xs text-paper/55">الاسم</dt>
            <dd className="mt-1 font-display text-2xl font-bold">{member.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs text-paper/55">التخصص</dt>
            <dd className="mt-1 font-medium">
              {member.department} — {member.level}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-paper/55">اللجنة</dt>
            <dd className="mt-1 font-medium text-gold-soft">{member.committee}</dd>
          </div>
        </dl>

        <footer className="relative mt-7 flex items-center justify-between border-t border-paper/15 pt-4 text-xs text-paper/60">
          <span>{club.season}</span>
          <span className="text-gold-soft">بانتظار البطاقة الورقية</span>
        </footer>
      </article>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <a
          href={whatsappLink(contacts[0].wa, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-5 py-3.5 font-semibold text-white transition hover:bg-[#187a41] active:scale-[0.98]"
        >
          <WhatsAppIcon className="size-5" />
          أكّد عبر واتساب
        </a>
        <button
          type="button"
          onClick={download}
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-full border border-brand/20 px-5 py-3.5 font-semibold text-ink transition hover:bg-parchment active:scale-[0.98] disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />}
          حفظ البطاقة
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-sm">
        <p className="text-ink/50">
          أو راسل:{" "}
          {contacts.slice(1).map((c, i) => (
            <span key={c.wa}>
              {i > 0 && " · "}
              <a href={whatsappLink(c.wa, message)} target="_blank" rel="noopener noreferrer" dir="ltr" className="font-semibold tabular-nums text-brand hover:underline">
                {c.label}
              </a>
            </span>
          ))}
        </p>
        <button type="button" onClick={onAnother} className="inline-flex items-center gap-1.5 font-medium text-ink/60 hover:text-brand">
          <UserPlus className="size-4" /> تسجيل طالب آخر
        </button>
      </div>
    </div>
  );
}
