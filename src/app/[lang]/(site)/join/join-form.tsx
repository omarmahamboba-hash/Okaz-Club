"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Download, IdCard, Loader2, Share2, ShieldCheck, UserPlus } from "lucide-react";
import { joinClub, recoverCard } from "./actions";
import { committees, departmentGroups, levels } from "@/content/site";
import { fill, label } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { OTHER_DEPARTMENT, membershipFields, type FieldErrors, type JoinState, type Member } from "@/lib/membership";
import { WhatsAppIcon } from "@/components/brand";
import { Confetti } from "@/components/confetti";
import { LivingCard } from "./living-card";
import { MembershipProgress, type Status } from "./membership-progress";

const STORAGE_KEY = "okaz:member";
const initial: JoinState = { status: "idle" };
type Field = keyof FieldErrors;

/** الخادم والتحقق يعيدان مفتاح الخطأ، ونعرضه بلغة الصفحة */
function useErrorText() {
  const { t } = useI18n();
  const all = t.errors as Record<string, string>;
  return (key?: string) => (key ? (all[key] ?? key) : undefined);
}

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

  const keep = (m: Member) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
    } catch {}
  };

  if (member) {
    return (
      <MemberResult
        member={member}
        onCode={(code) => {
          // بطاقات سُجّلت قبل إضافة الرمز: يصلها من الخادم ويُحفظ معها
          const { justJoined: _j, existing: _e, ...plain } = member as Member & { justJoined?: boolean; existing?: boolean };
          keep({ ...plain, code });
          setMember((m) => (m ? { ...m, code } : m));
        }}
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
      onSuccess={(m, existing) => {
        keep(m);
        setMember({ ...m, ...(existing ? { existing: true } : { justJoined: true }) } as Member);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    />
  );
}

function FormInner({ onSuccess }: { onSuccess: (m: Member, existing?: boolean) => void }) {
  const [recovering, setRecovering] = useState(false);
  if (recovering) return <RecoverPanel onFound={(m) => onSuccess(m, true)} onBack={() => setRecovering(false)} />;
  return <JoinFields onSuccess={onSuccess} onRecover={() => setRecovering(true)} />;
}

/** «سجّلت من قبل؟»: البطاقة تُعرض بالرقم والاسم معًا، ولا يُنشأ تسجيل ثانٍ */
function RecoverPanel({ onFound, onBack }: { onFound: (m: Member) => void; onBack: () => void }) {
  const [state, action, pending] = useActionState(recoverCard, initial);
  const { t } = useI18n();
  const te = useErrorText();
  useEffect(() => {
    if (state.status === "existing") onFound(state.member);
  }, [state, onFound]);
  const err = state.status === "error" ? state : null;
  const v = err?.values ?? {};

  return (
    <div className="animate-rise rounded-[2rem] border border-brand/10 bg-paper p-6 shadow-[0_30px_80px_-40px_rgb(71_35_25/0.45)] sm:p-9">
      <p className="font-display text-xl font-bold text-ink">{t.recover.title}</p>
      <p className="mt-1 mb-6 text-sm leading-7 text-ink/60">{t.recover.lead}</p>
      {err && !err.fieldErrors && (
        <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-sienna/25 bg-sienna/10 p-4 text-sm text-brand-deep">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <p>{te(err.message)}</p>
        </div>
      )}
      <form action={action} key={JSON.stringify(v)} noValidate className="space-y-5">
        <Field label={t.form.phone} name="r-phone" error={te(err?.fieldErrors?.phone)}>
          <div className="relative">
            <WhatsAppIcon className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-[#1f8f4e]" />
            <input id="r-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required dir="ltr" defaultValue={v.phone} placeholder="41 23 45 67" className={`${inputCls(err?.fieldErrors?.phone)} tabular-nums ltr:pl-12 rtl:pr-12 rtl:text-right`} />
          </div>
        </Field>
        <Field label={t.form.fullName} name="r-name" error={te(err?.fieldErrors?.fullName)}>
          <input id="r-name" name="fullName" type="text" autoComplete="name" required maxLength={80} defaultValue={v.fullName} placeholder={t.form.fullNamePlaceholder} className={inputCls(err?.fieldErrors?.fullName)} />
        </Field>
        <button disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-display font-bold text-cream transition hover:bg-brand-deep active:scale-[0.99] disabled:opacity-70">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <IdCard className="size-5" />}
          {t.recover.submit}
        </button>
      </form>
      <button type="button" onClick={onBack} className="mx-auto mt-4 block text-sm font-semibold text-ink/55 hover:text-brand">
        {t.recover.back}
      </button>
    </div>
  );
}

function JoinFields({ onSuccess, onRecover }: { onSuccess: (m: Member, existing?: boolean) => void; onRecover: () => void }) {
  const [state, action, pending] = useActionState(joinClub, initial);
  const { t, href } = useI18n();
  const te = useErrorText();
  const [errors, setErrors] = useState<FieldErrors>({});
  const params = useSearchParams();
  const alertRef = useRef<HTMLDivElement>(null);

  const requested = params.get("committee");
  const preselected = committees.some((c) => c.name === requested) ? requested! : committees[0].name;

  useEffect(() => {
    if (state.status === "success") onSuccess(state.member);
    if (state.status === "existing") onSuccess(state.member, true);
    if (state.status === "error") {
      setErrors(state.fieldErrors ?? {});
      const first = state.fieldErrors && Object.keys(state.fieldErrors)[0];
      if (first) document.getElementById(first)?.focus();
      else alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [state, onSuccess]);

  function validate(name: Field, value: string) {
    const r = membershipFields.shape[name].safeParse(value);
    setErrors((e) => ({ ...e, [name]: r.success ? undefined : r.error.issues[0]?.message }));
  }
  const isField = (n: string): n is Field => n in membershipFields.shape;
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
  const [dept, setDept] = useState(v.department ?? "");
  useEffect(() => setDept(v.department ?? ""), [v.department]);
  const other = dept === OTHER_DEPARTMENT;
  const hasFieldErrors = Object.values(errors).some(Boolean);

  return (
    <div className="rounded-[2rem] border border-brand/10 bg-paper p-6 shadow-[0_30px_80px_-40px_rgb(71_35_25/0.45)] sm:p-9">
      <button type="button" onClick={onRecover} className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-parchment/70 px-4 py-3 text-sm font-semibold text-brand ring-1 ring-brand/10 transition hover:bg-sand">
        <IdCard className="size-4" /> {t.recover.link}
      </button>
      {err && !hasFieldErrors && (
        <div ref={alertRef} role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border border-sienna/25 bg-sienna/10 p-4 text-sm text-brand-deep">
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <p>{te(err.message)}</p>
        </div>
      )}

      <form action={action} key={JSON.stringify(v)} noValidate onBlur={onBlur} onChange={onChange} className="space-y-6">
        <Field label={t.form.fullName} name="fullName" error={te(errors.fullName)}>
          <input id="fullName" name="fullName" type="text" autoComplete="name" required maxLength={80} defaultValue={v.fullName} placeholder={t.form.fullNamePlaceholder} className={inputCls(errors.fullName)} aria-invalid={!!errors.fullName} />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={t.form.department} name="department" error={te(errors.department)}>
            <select id="department" name="department" required value={dept} onChange={(e) => setDept(e.target.value)} className={inputCls(errors.department)} aria-invalid={!!errors.department}>
              <option value="" disabled>
                {t.form.choose}
              </option>
              {departmentGroups.map((g) => (
                <optgroup key={g.label} label={label(t.options.groups, g.label)}>
                  {g.items.map((d) => (
                    <option key={d.name} value={d.name}>
                      {label(t.options.departments, d.name)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {/* يظهر تحت «التخصص» مباشرة على الهاتف، وبعرض كامل على الشاشات الواسعة */}
          <div className={other ? "animate-rise [animation-duration:0.4s] sm:order-3 sm:col-span-2" : "hidden"}>
            <Field label={t.form.departmentOther} name="departmentOther" error={te(errors.departmentOther)}>
              <input
                id="departmentOther"
                name="departmentOther"
                type="text"
                maxLength={60}
                disabled={!other}
                defaultValue={v.departmentOther}
                placeholder={t.form.departmentOtherPlaceholder}
                className={inputCls(errors.departmentOther)}
                aria-invalid={!!errors.departmentOther}
              />
            </Field>
          </div>
          <div className="sm:order-2">
          <Field label={t.form.level} name="level" error={te(errors.level)}>
            <select id="level" name="level" required defaultValue={v.level ?? ""} className={inputCls(errors.level)} aria-invalid={!!errors.level}>
              <option value="" disabled>
                {t.form.choose}
              </option>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {label(t.options.levels, l)}
                </option>
              ))}
            </select>
          </Field>
          </div>

        </div>

        <Field label={t.form.phone} name="phone" error={te(errors.phone)}>
          <div className="relative">
            <WhatsAppIcon className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-[#1f8f4e]" />
            <input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required dir="ltr" defaultValue={v.phone} placeholder="41 23 45 67" className={`${inputCls(errors.phone)} tabular-nums ltr:pl-12 rtl:pr-12 rtl:text-right`} aria-invalid={!!errors.phone} />
          </div>
        </Field>

        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-ink">{t.form.committee}</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {committees.map((c) => (
              <label
                key={c.name}
                className="relative flex cursor-pointer items-center gap-3 rounded-2xl border border-brand/12 bg-parchment/50 px-4 py-3.5 transition hover:border-brand/30 active:scale-[0.99] has-[:checked]:border-brand has-[:checked]:bg-sand/70 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay"
              >
                <input type="radio" name="committee" value={c.name} defaultChecked={(v.committee ?? preselected) === c.name} className="peer sr-only" />
                <span className="grid size-5 shrink-0 place-items-center rounded-full border border-brand/30 bg-paper transition peer-checked:border-brand peer-checked:bg-brand">
                  <Check className="size-3 text-cream" strokeWidth={3} />
                </span>
                <span className="text-sm font-semibold text-ink">{t.options.committees[c.name]?.name ?? c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label={t.form.skills} name="skills" error={te(errors.skills)} optional={t.form.optional}>
          <textarea id="skills" name="skills" rows={2} maxLength={300} defaultValue={v.skills} placeholder={t.form.skillsPlaceholder} className={`${inputCls(errors.skills)} resize-none`} />
        </Field>

        {/* فخ الروبوتات */}
        <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="group flex w-full items-center justify-center gap-3 rounded-full bg-brand px-6 py-4 font-display text-base font-bold text-cream shadow-[0_18px_40px_-18px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" aria-label={t.form.sending} />
          ) : (
            <>
              {t.form.submit}
              <ArrowLeft className="size-5 transition-transform ltr:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </>
          )}
        </button>
        <p className="-mt-2 text-center text-xs leading-6 text-ink/45">
          {t.form.consent1}{" "}
          <Link href={href("/privacy")} className="font-semibold text-brand underline-offset-4 hover:underline">
            {t.form.consent2}
          </Link>
          .
        </p>
      </form>
    </div>
  );
}

function inputCls(error?: string) {
  return `block w-full rounded-2xl border bg-parchment/40 px-4 py-3.5 text-[0.95rem] text-ink placeholder:text-ink/35 outline-none transition focus:bg-paper focus:ring-4 ${
    error ? "border-sienna focus:border-sienna focus:ring-sienna/15" : "border-brand/15 focus:border-brand/60 focus:ring-gold/25"
  }`;
}

function Field({ label, name, optional, error, children }: { label: string; name: string; optional?: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 flex items-baseline gap-1.5 text-sm font-semibold text-ink">
        {label}
        {optional && <span className="text-xs font-normal text-ink/40">{optional}</span>}
      </label>
      {children}
      <p className={`overflow-hidden text-xs text-sienna transition-all ${error ? "mt-1.5 max-h-10" : "max-h-0"}`} role={error ? "alert" : undefined}>
        {error}
      </p>
    </div>
  );
}

function MemberResult({ member, onAnother, onCode }: { member: Member & { justJoined?: boolean; existing?: boolean }; onAnother: () => void; onCode: (code: string) => void }) {
  const { t } = useI18n();
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    try {
      setCanShare(!!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] }));
    } catch {}
  }, []);

  const firstName = member.fullName.trim().split(/\s+/)[0];

  // احتفال التسجيل: مرة واحدة لحظة النجاح
  const [burst, setBurst] = useState(member.justJoined ? 1 : 0);

  // الختم: حين يقبل القائد الدفع تنقلب البطاقة ويُطبع عليها «عضو مؤكَّد» (أول مرة فقط على هذا الجهاز)
  const [verified, setVerified] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const onStatus = useCallback(
    (s: Status) => {
      const ok = s === "approved" || s === "card_delivered";
      setVerified(ok);
      if (!ok) return;
      const key = `okaz:stamped:${member.id}`;
      try {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");
      } catch {
        return;
      }
      setCelebrate(true);
      setTimeout(() => setBurst((b) => b + 1), 1500);
    },
    [member.id],
  );

  async function render() {
    const el = cardRef.current!;
    const { toBlob } = await import("html-to-image");
    const blob = await toBlob(el, { pixelRatio: 1080 / el.offsetWidth, cacheBust: true });
    if (!blob) throw new Error("render failed");
    return new File([blob], `okaz-${member.id}.png`, { type: "image/png" });
  }

  async function save() {
    setBusy("save");
    try {
      const file = await render();
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally {
      setBusy(null);
    }
  }

  async function share() {
    setBusy("share");
    try {
      const file = await render();
      await navigator.share({ files: [file], title: t.result.shareTitle, text: t.club.name });
    } catch {
      // ألغى المستخدم المشاركة
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
    <Confetti fire={burst} />
    <div className="animate-rise space-y-5">
      <div role="status" className="mx-auto flex max-w-md items-start gap-3.5 rounded-3xl bg-[#1f8f4e]/10 p-4 ring-1 ring-[#1f8f4e]/20 sm:p-5">
        <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-[#1f8f4e]" />
        <div>
          <p className="font-display text-lg font-bold text-ink">
            {fill(member.existing ? t.result.existingTitle : member.justJoined ? t.result.welcomeNew : t.result.welcomeBack, { name: firstName })}
          </p>
          <p className="mt-1 text-sm leading-6 text-ink/65">
            {member.existing && <>{t.result.existingLead} </>}
            {t.result.serial}{" "}
            <b dir="ltr" className="font-mono text-ink">
              {member.id}
            </b>
            {!member.existing && <>. {t.result.nextStep}</>}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-md">
        <MembershipProgress member={member} onStatus={onStatus} onCode={onCode} />
      </div>

      <p className="mx-auto max-w-md pt-2 text-sm font-bold text-ink">{t.result.yourCard}</p>
      <LivingCard ref={cardRef} member={member} verified={verified} celebrate={celebrate} />
      {member.code && (
        <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-parchment/70 px-4 py-3 ring-1 ring-brand/10">
          <ShieldCheck className="size-6 shrink-0 text-[#1f8f4e]" />
          <p className="min-w-0 flex-1 text-xs leading-5 text-ink/60">
            <b className="text-ink">{t.result.code}: </b>
            <b dir="ltr" className="font-mono text-sm tracking-wider text-brand">
              {member.code.slice(0, 4)}-{member.code.slice(4)}
            </b>
            <br />
            {t.result.codeHint}
          </p>
        </div>
      )}

      <div className="mx-auto grid max-w-md gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={canShare ? share : save}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3.5 font-semibold text-cream transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-60 sm:col-span-2"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : canShare ? <Share2 className="size-5" /> : <Download className="size-5" />}
          {canShare ? t.result.share : t.result.save}
        </button>
        {canShare && (
          <button
            type="button"
            onClick={save}
            disabled={busy !== null}
            className="flex items-center justify-center gap-2 rounded-full border border-brand/20 px-5 py-3.5 font-semibold text-ink transition hover:bg-parchment active:scale-[0.98] disabled:opacity-60 sm:col-span-2"
          >
            <Download className="size-5" />
            {t.result.saveShort}
          </button>
        )}
      </div>

      <div className="mx-auto flex max-w-md justify-center">
        <button type="button" onClick={onAnother} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-brand">
          <UserPlus className="size-4" /> {t.result.another}
        </button>
      </div>
    </div>
    </>
  );
}
