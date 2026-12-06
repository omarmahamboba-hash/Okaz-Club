"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** يسجّل عامل الخدمة (في الإنتاج فقط) */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const go = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }, []);
  return null;
}

/** زر «تثبيت التطبيق»: يظهر فقط حين يكون التثبيت ممكنًا */
export function InstallButton({ className = "" }: { className?: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onInstalled = () => setEvt(null);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!evt && !ios) return null;

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={async () => {
          if (evt) {
            await evt.prompt();
            await evt.userChoice;
            setEvt(null);
          } else setHint((v) => !v);
        }}
        className={className}
      >
        <Download className="size-4" /> تثبيت التطبيق
      </button>
      {hint && (
        <span role="dialog" className="absolute bottom-full start-0 z-50 mb-2 w-64 rounded-2xl bg-paper p-4 text-start text-xs leading-6 text-ink shadow-xl ring-1 ring-brand/10">
          <button type="button" aria-label="إغلاق" onClick={() => setHint(false)} className="absolute end-2 top-2 text-ink/40">
            <X className="size-4" />
          </button>
          في Safari اضغط <Share className="inline size-3.5 align-[-2px] text-brand" /> «مشاركة» ثم اختر <b>«إضافة إلى الشاشة الرئيسية»</b>.
        </span>
      )}
    </span>
  );
}
