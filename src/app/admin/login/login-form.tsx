"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { login, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="space-y-3 rounded-[1.75rem] bg-paper p-6 shadow-[0_30px_70px_-40px_rgb(71_35_25/0.5)]">
      <label htmlFor="email" className="sr-only">
        البريد الإلكتروني
      </label>
      <input
        id="email"
        name="email"
        type="email"
        dir="ltr"
        autoComplete="username"
        required
        autoFocus
        defaultValue={state.email}
        placeholder="البريد الإلكتروني"
        className={`${inputCls(!!state.error)} text-left placeholder:text-right`}
      />
      <label htmlFor="password" className="sr-only">
        كلمة المرور
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={show ? "text" : "password"}
          dir="ltr"
          autoComplete="current-password"
          required
          placeholder="كلمة المرور"
          aria-invalid={!!state.error}
          className={`${inputCls(!!state.error)} pl-12 text-left placeholder:text-right`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "إخفاء" : "إظهار"}
          className="absolute top-1/2 left-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink/50 hover:bg-sand"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-sienna">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="!mt-5 flex w-full items-center justify-center rounded-full bg-brand py-3.5 font-display font-bold text-paper transition hover:bg-brand-deep active:scale-[0.99] disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-5 animate-spin" /> : "دخول"}
      </button>
      <p className="pt-1 text-center text-xs text-ink/45">الحساب يُنشئه الرئيس. نسيت كلمة المرور؟ اطلب منه إعادة تعيينها.</p>
    </form>
  );
}

function inputCls(error: boolean) {
  return `block w-full rounded-2xl border bg-parchment/40 px-4 py-3.5 text-ink outline-none transition focus:bg-paper focus:ring-4 ${
    error ? "border-sienna focus:ring-sienna/15" : "border-brand/15 focus:border-brand/60 focus:ring-gold/25"
  }`;
}
