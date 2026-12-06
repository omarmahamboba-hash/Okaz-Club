"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Check, Copy, Crown, KeyRound, Loader2, Plus, Trash2, X } from "lucide-react";
import { addLeader, removeLeader, resetLeaderPassword, type TeamState } from "../../actions";
import type { Admin } from "@/lib/auth";

type Created = NonNullable<TeamState["created"]>;

export function TeamManager({ admins, me }: { admins: Admin[]; me: string }) {
  const [state, action, pending] = useActionState<TeamState, FormData>(addLeader, {});
  const [shown, setShown] = useState<Created | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.created) {
      setShown(state.created);
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <>
      {shown && <Credentials c={shown} onClose={() => setShown(null)} />}

      <form ref={formRef} action={action} className="rounded-3xl bg-paper p-5 shadow-sm ring-1 ring-brand/10">
        <p className="mb-3 text-sm font-semibold text-ink/70">حساب جديد لقائد</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_1.3fr_auto]">
          <input name="name" maxLength={60} placeholder="الاسم" className={inputCls} aria-label="الاسم" />
          <input name="email" type="email" required dir="ltr" placeholder="البريد الإلكتروني" className={`${inputCls} text-left placeholder:text-right`} aria-label="البريد الإلكتروني" />
          <button
            disabled={pending}
            className="flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3 font-semibold text-cream transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
            إنشاء
          </button>
        </div>
        {state.error && (
          <p role="alert" className="mt-3 text-sm text-sienna">
            {state.error}
          </p>
        )}
      </form>

      <ul className="divide-y divide-brand/8 overflow-hidden rounded-3xl bg-paper shadow-sm ring-1 ring-brand/10">
        {admins.map((a) => (
          <Row key={a.email} admin={a} me={a.email === me} onReset={setShown} />
        ))}
      </ul>
    </>
  );
}

/** بيانات الدخول تظهر مرة واحدة فقط */
function Credentials({ c, onClose }: { c: Created; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `حسابك في لوحة قادة نادي عكاظ الثقافي${c.name ? ` (${c.name})` : ""}\nالبريد: ${c.email}\nكلمة المرور: ${c.password}\nالدخول من: ${location.origin}/admin\nيمكنك تغيير كلمة المرور من «حسابي» بعد الدخول.`;

  return (
    <div role="status" className="animate-rise rounded-3xl border border-gold/50 bg-gold-soft/30 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ink">بيانات الدخول — {c.name ?? c.email}</p>
          <p className="mt-0.5 text-xs text-ink/55">أرسلها للقائد الآن، فلن تظهر مرة أخرى.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-8 shrink-0 place-items-center rounded-full text-ink/40 hover:bg-paper">
          <X className="size-4" />
        </button>
      </div>
      <dl dir="ltr" className="mt-4 space-y-1.5 rounded-2xl bg-paper p-4 text-left font-mono text-sm">
        <div className="flex gap-2">
          <dt className="text-ink/40">email</dt>
          <dd className="truncate text-ink">{c.email}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-ink/40">password</dt>
          <dd className="font-bold tracking-wide text-brand">{c.password}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-semibold text-cream transition hover:bg-brand-deep active:scale-[0.98]"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "نُسخت" : "نسخ الرسالة كاملة"}
      </button>
    </div>
  );
}

function Row({ admin, me, onReset }: { admin: Admin; me: boolean; onReset: (c: Created) => void }) {
  const [pending, start] = useTransition();
  const president = admin.role === "president";

  return (
    <li className={`flex items-center gap-3 px-5 py-4 ${pending ? "opacity-50" : ""}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-full font-display font-bold ${president ? "bg-gold text-night" : "bg-sand text-brand"}`}>
        {president ? <Crown className="size-4" /> : (admin.name ?? admin.email).trim().charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">
          {admin.name ?? "—"} {me && <span className="text-xs font-normal text-ink/40">(أنت)</span>}
        </p>
        <p dir="ltr" className="truncate text-right text-sm text-ink/50">
          {admin.email}
        </p>
      </div>
      {president ? (
        <span className="text-xs font-semibold text-brand">الرئيس</span>
      ) : (
        <div className="flex gap-1">
          <button
            type="button"
            disabled={pending}
            title="كلمة مرور جديدة"
            aria-label={`كلمة مرور جديدة لـ ${admin.email}`}
            onClick={() => {
              if (!confirm(`إنشاء كلمة مرور جديدة لـ ${admin.name ?? admin.email}؟ القديمة ستتوقف.`)) return;
              start(async () => {
                const r = await resetLeaderPassword(admin.email);
                if (r.created) onReset(r.created);
                else if (r.error) alert(r.error);
              });
            }}
            className="grid size-9 place-items-center rounded-full text-ink/35 transition hover:bg-sand hover:text-brand"
          >
            <KeyRound className="size-4" />
          </button>
          <button
            type="button"
            disabled={pending}
            title="حذف الحساب"
            aria-label={`حذف ${admin.email}`}
            onClick={() => {
              if (confirm(`حذف حساب ${admin.name ?? admin.email}؟`)) start(() => removeLeader(admin.email));
            }}
            className="grid size-9 place-items-center rounded-full text-ink/35 transition hover:bg-sienna/10 hover:text-sienna"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}
    </li>
  );
}

const inputCls =
  "block w-full rounded-2xl border border-brand/15 bg-parchment/40 px-4 py-3 text-ink outline-none transition focus:border-brand/60 focus:bg-paper focus:ring-4 focus:ring-gold/25";
