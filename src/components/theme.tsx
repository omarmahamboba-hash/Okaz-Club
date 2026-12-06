"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "okaz:theme";
const LIGHT_BAR = "#883a09";
const DARK_BAR = "#16100c";

/**
 * يُنفَّذ قبل أول رسم (داخل <head>): يطبّق اختيار الزائر، أو إعداد هاتفه إن لم يختر،
 * فلا يومض الموقع بالأبيض قبل أن يصير ليليًا.
 */
export const themeBoot = `(function(){try{var t=localStorage.getItem("${KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})();`;

const listeners = new Set<() => void>();
function subscribe(l: () => void) {
  listeners.add(l);
  // إن لم يختر الزائر، نتبع تغيّر إعداد الهاتف مباشرة
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (!localStorage.getItem(KEY)) apply(mq.matches);
  };
  mq.addEventListener("change", onSystem);
  return () => {
    listeners.delete(l);
    mq.removeEventListener("change", onSystem);
  };
}
const isDark = () => document.documentElement.classList.contains("dark");

function apply(dark: boolean) {
  const root = document.documentElement;
  // انتقال ناعم للألوان لحظة التبديل فقط
  root.classList.add("theme-switching");
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? DARK_BAR : LIGHT_BAR));
  setTimeout(() => root.classList.remove("theme-switching"), 350);
  listeners.forEach((l) => l());
}

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return {
    dark,
    toggle() {
      const next = !isDark();
      try {
        localStorage.setItem(KEY, next ? "dark" : "light");
      } catch {
        // التخزين محظور: يبقى التبديل لهذه الزيارة فقط
      }
      apply(next);
    },
  };
}

/** زر الشمس/القمر */
export function ThemeToggle({ className = "", labels }: { className?: string; labels: { toDark: string; toLight: string } }) {
  const { dark, toggle } = useTheme();
  const label = dark ? labels.toLight : labels.toDark;
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={className}>
      <span className="relative grid size-5 place-items-center">
        <Sun className={`absolute size-5 transition duration-300 ${dark ? "scale-100 rotate-0 opacity-100" : "scale-50 -rotate-90 opacity-0"}`} />
        <Moon className={`absolute size-5 transition duration-300 ${dark ? "scale-50 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"}`} />
      </span>
    </button>
  );
}

/** صفّ كامل للقائمة على الهاتف: نص + مفتاح */
export function ThemeRow({ label, className = "" }: { label: string; className?: string }) {
  const { dark, toggle } = useTheme();
  return (
    <button type="button" role="switch" aria-checked={dark} onClick={toggle} className={`flex w-full items-center gap-3 ${className}`}>
      {dark ? <Moon className="size-5 text-gold" /> : <Sun className="size-5 text-ochre" />}
      <span className="flex-1 text-start">{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${dark ? "bg-gold" : "bg-sand"}`}>
        <span className={`absolute top-1 size-5 rounded-full bg-cream shadow-sm transition-[inset-inline-start] duration-200 ${dark ? "start-6" : "start-1"}`} />
      </span>
    </button>
  );
}
