"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Users } from "lucide-react";
import { setMemberCounter } from "../actions";

const studentsWord = (n: number) => (n % 100 >= 3 && n % 100 <= 10 ? "طلاب" : n % 100 >= 11 ? "طالبًا" : "طالب");

/** مفتاح إظهار عدّاد «انضم إلى عكاظ N طالبًا» في الصفحة الرئيسية */
export function CounterToggle({ initial, count }: { initial: boolean; count: number }) {
  const [saved, setSaved] = useState(initial);
  const [on, setOn] = useOptimistic(saved);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);

  const toggle = () =>
    start(async () => {
      const next = !on;
      setOn(next);
      setError(false);
      const r = await setMemberCounter(next).catch(() => ({ ok: false }));
      if (r.ok) setSaved(next);
      else setError(true);
    });

  return (
    <section className="rounded-[1.75rem] bg-paper p-5 ring-1 ring-brand/5 sm:p-6" aria-labelledby="site-settings">
      <h2 id="site-settings" className="mb-4 font-display text-lg font-bold text-ink">
        الصفحة الرئيسية
      </h2>
      <div className="flex items-center gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-parchment text-brand">
          <Users className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">عدّاد المنتسبين</p>
          <p className="text-xs leading-5 text-ink/55">
            «انضم إلى عكاظ {count} {studentsWord(count)} هذا الموسم» — {on ? "ظاهر للزوار" : "مخفي عن الزوار"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="إظهار عدّاد المنتسبين في الصفحة الرئيسية"
          onClick={toggle}
          disabled={pending}
          className={`relative h-8 w-14 shrink-0 touch-manipulation rounded-full transition-colors duration-200 disabled:opacity-70 ${on ? "bg-[#1f8f4e]" : "bg-sand"}`}
        >
          <span
            className={`absolute top-1 size-6 rounded-full bg-white shadow-sm transition-[inset-inline-start] duration-200 ${on ? "start-7" : "start-1"}`}
          />
        </button>
      </div>
      {count < 3 && on && <p className="mt-3 text-xs text-ink/50">يظهر العدّاد تلقائيًا حين يبلغ عدد المنتسبين 3 أو أكثر.</p>}
      {error && <p className="mt-3 text-sm text-sienna">تعذّر الحفظ. حاول مجددًا.</p>}
    </section>
  );
}
