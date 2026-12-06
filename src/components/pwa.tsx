"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { Mark } from "./brand";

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
  const muted = tone === "dark" ? "text-paper/70" : "text-ink/65";
  const chip = tone === "dark" ? "bg-paper/10 text-paper" : "bg-sand text-brand";
  return (
    <ol className={`space-y-2.5 text-sm ${muted}`}>
      <li className="flex items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${chip}`}>
          <Share className="size-4" />
        </span>
        <span>
          اضغط زر <b className={tone === "dark" ? "text-paper" : "text-ink"}>المشاركة</b> أسفل Safari
        </span>
      </li>
      <li className="flex items-center gap-2.5">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl ${chip}`}>
          <PlusSquare className="size-4" />
        </span>
        <span>
          اختر <b className={tone === "dark" ? "text-paper" : "text-ink"}>«إضافة إلى الشاشة الرئيسية»</b>
        </span>
      </li>
    </ol>
  );
}

/** زر «تثبيت التطبيق»: يظهر فقط حين يكون التثبيت ممكنًا */
export function InstallButton({ className = "" }: { className?: string }) {
  const app = useInstall();
  const [hint, setHint] = useState(false);
  if (!app.available) return null;

  return (
    <span className="relative inline-flex">
      <button type="button" onClick={() => (app.canPrompt ? app.prompt() : setHint((v) => !v))} className={className}>
        <Download className="size-4" /> تثبيت التطبيق
      </button>
      {hint && (
        <span role="dialog" className="absolute bottom-full start-0 z-50 mb-2 w-72 rounded-2xl bg-paper p-4 text-start shadow-xl ring-1 ring-brand/10">
          <button type="button" aria-label="إغلاق" onClick={() => setHint(false)} className="absolute end-2 top-2 text-ink/40">
            <X className="size-4" />
          </button>
          <IosSteps />
        </span>
      )}
    </span>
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
    <div className={`fixed inset-x-3 z-50 ${aboveNav ? "bottom-[calc(5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"} mx-auto max-w-md animate-rise md:hidden`} role="dialog" aria-label="تثبيت التطبيق">
      <div className="grain relative overflow-hidden rounded-[1.75rem] bg-ink p-4 text-paper shadow-[0_24px_60px_-20px_rgb(30_14_6/0.8)]">
        <button type="button" onClick={close} aria-label="لاحقًا" className="absolute end-3 top-3 grid size-8 place-items-center rounded-full text-paper/50 hover:bg-paper/10">
          <X className="size-4" />
        </button>
        <div className="flex items-center gap-3 pe-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-paper">
            <Mark className="h-9 w-auto" />
          </span>
          <div>
            <p className="font-display font-bold">ثبّت تطبيق نادي عكاظ</p>
            <p className="mt-0.5 text-xs leading-5 text-paper/65">تصلك إشعارات قبول انتسابك والإعلانات، وتفتحه بلمسة.</p>
          </div>
        </div>

        {steps ? (
          <div className="mt-4 rounded-2xl bg-paper/5 p-3 ring-1 ring-paper/10">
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
            className="mt-4 flex w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-gold py-3 font-display font-bold text-ink transition active:scale-[0.98]"
          >
            <Download className="size-5" /> {app.canPrompt ? "تثبيت الآن" : "كيف أثبّته؟"}
          </button>
        )}
      </div>
    </div>
  );
}
