"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Download, Loader2, Share2, UserPlus } from "lucide-react";
import { joinClub } from "./actions";
import { club, committees, contacts, departmentGroups, feeText, levels, whatsappLink } from "@/content/site";
import { OTHER_DEPARTMENT, membershipFields, type FieldErrors, type JoinState, type Member } from "@/lib/membership";
import { WhatsAppIcon } from "@/components/brand";
import { MemberCard as MemberCardView } from "./member-card";
import { FeeBox } from "./fee-box";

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
      <MemberResult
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
        setMember({ ...m, justJoined: true } as Member);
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
            <select id="department" name="department" required value={dept} onChange={(e) => setDept(e.target.value)} className={inputCls(errors.department)} aria-invalid={!!errors.department}>
              <option value="" disabled>
                اختر
              </option>
              {departmentGroups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((d) => (
                    <option key={d.name}>{d.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          {/* يظهر تحت «التخصص» مباشرة على الهاتف، وبعرض كامل على الشاشات الواسعة */}
          <div className={other ? "animate-rise [animation-duration:0.4s] sm:order-3 sm:col-span-2" : "hidden"}>
            <Field label="اكتب اسم تخصصك" name="departmentOther" error={errors.departmentOther}>
              <input
                id="departmentOther"
                name="departmentOther"
                type="text"
                maxLength={60}
                disabled={!other}
                defaultValue={v.departmentOther}
                placeholder="مثال: علم النفس"
                className={inputCls(errors.departmentOther)}
                aria-invalid={!!errors.departmentOther}
              />
            </Field>
          </div>
          <div className="sm:order-2">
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
        <p className="-mt-2 text-center text-xs leading-6 text-ink/45">
          بإرسال الاستمارة توافق على{" "}
          <Link href="/privacy" className="font-semibold text-brand underline-offset-4 hover:underline">
            شروط الانتساب وسياسة الخصوصية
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

function MemberResult({ member, onAnother }: { member: Member & { justJoined?: boolean }; onAnother: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    try {
      setCanShare(!!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] }));
    } catch {}
  }, []);

  const message = [
    `السلام عليكم فريق ${club.name}`,
    "أرغب في تأكيد انتسابي:",
    `• الرقم التسلسلي: ${member.id}`,
    `• الاسم: ${member.fullName}`,
    `• التخصص: ${member.department} — ${member.level}`,
    `• اللجنة: ${member.committee}`,
    `وأرفقت إثبات دفع رسوم الانتساب (${feeText}).`,
  ].join("\n");
  const firstName = member.fullName.trim().split(/\s+/)[0];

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
      await navigator.share({ files: [file], title: "بطاقة انتساب", text: club.name });
    } catch {
      // ألغى المستخدم المشاركة
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="animate-rise space-y-5">
      <div role="status" className="mx-auto flex max-w-md items-start gap-3.5 rounded-3xl bg-[#1f8f4e]/10 p-4 ring-1 ring-[#1f8f4e]/20 sm:p-5">
        <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-[#1f8f4e]" />
        <div>
          <p className="font-display text-lg font-bold text-ink">
            {member.justJoined ? `تم تسجيلك بنجاح يا ${firstName}!` : `مرحبًا مجددًا يا ${firstName}`}
          </p>
          <p className="mt-1 text-sm leading-6 text-ink/65">
            رقمك التسلسلي{" "}
            <b dir="ltr" className="font-mono text-ink">
              {member.id}
            </b>
            . هذه بطاقتك الرقمية، احفظها ثم أكمل الخطوتين أدناه لتستلم البطاقة الورقية.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-md overflow-hidden rounded-2xl shadow-[0_40px_80px_-40px_rgb(71_35_25/0.75)] ring-1 ring-brand/10">
        <MemberCardView ref={cardRef} member={member} />
      </div>

      <div className="mx-auto grid max-w-md gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={canShare ? share : save}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-3.5 font-semibold text-paper transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-60 sm:col-span-2"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : canShare ? <Share2 className="size-5" /> : <Download className="size-5" />}
          {canShare ? "مشاركة البطاقة" : "حفظ البطاقة"}
        </button>
        {canShare && (
          <button
            type="button"
            onClick={save}
            disabled={busy !== null}
            className="flex items-center justify-center gap-2 rounded-full border border-brand/20 px-5 py-3.5 font-semibold text-ink transition hover:bg-parchment active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="size-5" />
            حفظ
          </button>
        )}
        <a
          href={whatsappLink(contacts[0].wa, message)}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-5 py-3.5 font-semibold text-white transition hover:bg-[#187a41] active:scale-[0.98] ${canShare ? "" : "sm:col-span-2"}`}
        >
          <WhatsAppIcon className="size-5" />
          أرسل إثبات الدفع
        </a>
      </div>

      <ol className="mx-auto max-w-md space-y-3 rounded-3xl border border-brand/10 bg-paper p-4 sm:p-5">
        <p className="text-sm font-bold text-ink">ماذا بعد؟</p>
        <NextStep n={1} title={`ادفع ${feeText}`}>
          <FeeBox compact />
        </NextStep>
        <NextStep n={2} title="أرسل لقطة التحويل عبر واتساب">
          <p className="text-xs leading-6 text-ink/55">بزر «أرسل إثبات الدفع» أعلاه: الرسالة جاهزة برقمك التسلسلي، أرفق بها الصورة فقط.</p>
        </NextStep>
        <NextStep n={3} title="استلم بطاقتك الورقية">
          <p className="text-xs leading-6 text-ink/55">يتواصل معك فريق الانتساب بعد التأكد من الدفع لتستلمها في الكلية.</p>
        </NextStep>
      </ol>

      <div className="mx-auto flex max-w-md justify-center">
        <button type="button" onClick={onAnother} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-brand">
          <UserPlus className="size-4" /> تسجيل طالب آخر
        </button>
      </div>
    </div>
  );
}

function NextStep({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sand font-display text-xs font-bold text-brand">{n}</span>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="pt-0.5 text-sm font-semibold text-ink">{title}</p>
        {children}
      </div>
    </li>
  );
}
