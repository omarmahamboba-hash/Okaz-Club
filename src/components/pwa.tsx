"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { Mark } from "./brand";
import { useI18n } from "@/i18n/provider";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/* ---------- حالة التثبيت (مشتركة بين كل المكوّنات) ----------
 * حدث beforeinstallprompt يصل مرة واحدة عند تحميل الصفحة، فنلتقطه فورًا ونحفظه. */
let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}
export const isIos = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

/** هل يمكن التثبيت الآن؟ وكيف؟ */
export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribe, () => deferred !== null, () => false);
  const done = useSyncExternalStore(subscribe, () => installed, () => false);
  const [env, setEnv] = useState({ standalone: false, ios: false, ready: false });
  useEffect(() => setEnv({ standalone: isStandalone(), ios: isIos(), ready: true }), []);

  return {
    ready: env.ready,
    standalone: env.standalone || done,
    ios: env.ios,
    /** أندرويد/كروم: نافذة التثبيت الأصلية متاحة */
    canPrompt,
    available: env.ready && !env.standalone && !done && (canPrompt || env.ios),
    async prompt() {
      if (!deferred) return false;
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      emit();
      return outcome === "accepted";
    },
  };
}

/** يسجّل عامل الخدمة: يجعل الموقع قابلًا للتثبيت ويستقبل الإشعارات */
export function RegisterSW() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production" && !navigator.serviceWorker.controller) return;
    const go = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }, []);
  return null;
}

/** خطوات التثبيت على آيفون (Safari لا يوفّر زر تثبيت مباشر) */
export function IosSteps({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { t } = useI18n();
  const muted = tone === "dark" ? "text-cream/70" : "text-ink/65";
  const chip = tone === "dark" ? "bg-cream/10 text-cream" : "bg-sand text-brand";
  return (
    <ol className={`space-y-2.5 text-sm ${muted}`}>
      <li className="flex items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${chip}`}>
          <Share className="size-4" />
        </span>
        <span>
          {t.install.iosShare1} <b className={tone === "dark" ? "text-cream" : "text-ink"}>{t.install.iosShare2}</b> {t.install.iosShare3}
        </span>
      </li>
      <li className="flex items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${chip}`}>
          <PlusSquare className="size-4" />
        </span>
        <span>
          {t.install.iosAdd1} <b className={tone === "dark" ? "text-cream" : "text-ink"}>{t.install.iosAdd2}</b>
        </span>
      </li>
    </ol>
  );
}

/** زر «تثبيت التطبيق»: يظهر فقط حين يكون التثبيت ممكنًا */
export function InstallButton({
  className = "",
  label,
  placement = "top",
}: {
  className?: string;
  label?: React.ReactNode;
  /** اتجاه نافذة خطوات آيفون: فوق الزر (الفوتر) أو تحته (الرأس) */
  placement?: "top" | "bottom";
}) {
  const app = useInstall();
  const { t } = useI18n();
  const [hint, setHint] = useState(false);
  if (!app.available) return null;

  return (
    <span className="relative inline-flex">
      <button type="button" onClick={() => (app.canPrompt ? app.prompt() : setHint((v) => !v))} className={className} aria-label={t.header.installApp}>
        <Download className="size-4" /> {label ?? t.header.installApp}
      </button>
      {hint && (
        <span
          role="dialog"
          className={`absolute z-50 w-72 rounded-2xl bg-paper p-4 text-start shadow-xl ring-1 ring-brand/10 ${placement === "top" ? "start-0 bottom-full mb-2" : "end-0 top-full mt-2"}`}
        >
          <button type="button" aria-label={t.install.close} onClick={() => setHint(false)} className="absolute end-2 top-2 text-ink/40">
            <X className="size-4" />
          </button>
          <IosSteps />
        </span>
      )}
    </span>
  );
}

/**
 * بطاقة «حمّل التطبيق» الواضحة (في الفوتر): تظهر فقط إن كان التثبيت ممكنًا،
 * وتعرض خطوات آيفون في مكانها.
 */
export function InstallCard({ className = "" }: { className?: string }) {
  const app = useInstall();
  const { t } = useI18n();
  const [steps, setSteps] = useState(false);
  if (!app.available) return null;

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-paper/[0.06] p-4 ring-1 ring-gold/25 ${className}`}>
      <span aria-hidden className="pointer-events-none absolute -top-10 -left-10 size-32 rounded-full bg-gold/20 blur-2xl" />
      <div className="relative flex items-center gap-3.5">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cream shadow-[0_8px_24px_-10px_rgb(239_186_62/0.6)]">
          <Mark className="h-9 w-auto" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-white">{t.install.cardTitle}</p>
          <p className="mt-0.5 text-xs leading-5 text-white/75">{t.install.cardBody}</p>
        </div>
      </div>
      {steps ? (
        <div className="relative mt-4 rounded-2xl bg-cream/5 p-3 ring-1 ring-cream/10">
          <IosSteps tone="dark" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => (app.canPrompt ? app.prompt() : setSteps(true))}
          className="relative mt-4 flex w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-gold py-3 font-display font-bold text-night transition hover:bg-gold-soft active:scale-[0.98]"
        >
          <Download className="size-5" /> {app.canPrompt ? t.header.installApp : t.install.how}
        </button>
      )}
    </div>
  );
}

const DISMISS_KEY = "okaz:install-dismissed";
const DISMISS_DAYS = 5;

/**
 * شريط «ثبّت التطبيق» أسفل شاشة الهاتف: واضح لكن غير مزعج.
 * يظهر بعد ثوانٍ من فتح الموقع، ويختفي 5 أيام إن أُغلق.
 */
export function InstallBanner({ aboveNav = false }: { aboveNav?: boolean }) {
  const app = useInstall();
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    if (!app.available) return setShow(false);
    const last = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    if (Date.now() - last < DISMISS_DAYS * 86_400_000) return;
    const t = setTimeout(() => setShow(true), 3500);
    return () => clearTimeout(t);
  }, [app.available]);

  if (!show) return null;

  const close = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setShow(false);
  };

  return (
    <div className={`fixed inset-x-3 z-50 ${aboveNav ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"} mx-auto max-w-md animate-rise md:hidden`} role="dialog" aria-label={t.install.dialog}>
      <div className="grain relative overflow-hidden rounded-[1.75rem] bg-night p-4 text-cream shadow-[0_24px_60px_-20px_rgb(30_14_6/0.8)]">
        <button type="button" onClick={close} aria-label={t.install.later} className="absolute end-3 top-3 grid size-8 place-items-center rounded-full text-cream/50 hover:bg-cream/10">
          <X className="size-4" />
        </button>
        <div className="flex items-center gap-3 pe-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cream">
            <Mark className="h-9 w-auto" />
          </span>
          <div>
            <p className="font-display font-bold">{t.install.bannerTitle}</p>
            <p className="mt-0.5 text-xs leading-5 text-cream/65">{t.install.bannerBody}</p>
          </div>
        </div>

        {steps ? (
          <div className="mt-4 rounded-2xl bg-cream/5 p-3 ring-1 ring-cream/10">
            <IosSteps tone="dark" />
          </div>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (app.canPrompt) {
                if (await app.prompt()) setShow(false);
              } else setSteps(true);
            }}
            className="mt-4 flex w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-gold py-3 font-display font-bold text-night transition active:scale-[0.98]"
          >
            <Download className="size-5" /> {app.canPrompt ? t.install.installNow : t.install.how}
          </button>
        )}
      </div>
    </div>
  );
}
