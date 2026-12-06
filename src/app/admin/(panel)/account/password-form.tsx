"use client";

import { useActionState, useEffect, useRef } from "react";
import { Check, Loader2 } from "lucide-react";
import { changePassword, type PasswordState } from "../../actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-3 rounded-3xl bg-paper p-6 shadow-sm ring-1 ring-brand/10">
      <p className="font-semibold text-ink">تغيير كلمة المرور</p>
      <input name="current" type="password" dir="ltr" required autoComplete="current-password" placeholder="الحالية" aria-label="كلمة المرور الحالية" className={cls} />
      <input name="next" type="password" dir="ltr" required minLength={10} autoComplete="new-password" placeholder="الجديدة (10 أحرف فأكثر)" aria-label="كلمة المرور الجديدة" className={cls} />
      <input name="confirm" type="password" dir="ltr" required autoComplete="new-password" placeholder="تأكيد الجديدة" aria-label="تأكيد كلمة المرور الجديدة" className={cls} />
      {state.error && (
        <p role="alert" className="text-sm text-sienna">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-[#1f8f4e]">
          <Check className="size-4" /> تم تغيير كلمة المرور.
        </p>
      )}
      <button
        disabled={pending}
        className="flex w-full items-center justify-center rounded-full bg-brand py-3 font-semibold text-cream transition hover:bg-brand-deep active:scale-[0.99] disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-5 animate-spin" /> : "حفظ"}
      </button>
    </form>
  );
}

const cls =
  "block w-full rounded-2xl border border-brand/15 bg-parchment/40 px-4 py-3 text-left text-ink outline-none transition placeholder:text-right focus:border-brand/60 focus:bg-paper focus:ring-4 focus:ring-gold/25";
