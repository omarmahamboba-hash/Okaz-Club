"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Check, Download, Loader2 } from "lucide-react";
import { IosSteps, useInstall } from "./pwa";
import { subscribeMember } from "@/app/(site)/join/actions";
import { subscribeAdmin } from "@/app/admin/actions";

type Audience = "admin" | { id: string; token: string };
type State = "loading" | "unsupported" | "needs-install" | "denied" | "off" | "on";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
}

const save = (audience: Audience, sub: PushSubscription) =>
  audience === "admin" ? subscribeAdmin(sub.toJSON()) : subscribeMember(audience.id, audience.token, sub.toJSON());

/**
 * تفعيل إشعارات الهاتف، مع توجيه واضح لكل حالة:
 * أندرويد → زر واحد. آيفون → يجب تثبيت التطبيق أولًا. الإذن مرفوض → كيف يُعاد تفعيله.
 */
export function PushSetup({ audience, compact = false }: { audience: Audience; compact?: boolean }) {
  const app = useInstall();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!app.ready) return;
    (async () => {
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && KEY;
      // آيفون: الإشعارات متاحة فقط داخل التطبيق المثبّت
      if (!supported) return setState(app.ios && !app.standalone ? "needs-install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await registration().catch(() => null);
      const sub = await reg?.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        setState("on");
        save(audience, sub).catch(() => {}); // يبقي الاشتراك مربوطًا بصاحبه
      } else setState("off");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.ready, app.standalone, app.ios]);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }));
      const r = await save(audience, sub);
      if (!r.ok) throw new Error("save");
      setState("on");
    } catch {
      setError("تعذّر تفعيل الإشعارات. حاول مجددًا.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "unsupported") return null;
  if (state === "on")
    return compact ? null : (
      <p className="flex items-center gap-2 rounded-2xl bg-[#1f8f4e]/8 px-4 py-3 text-sm font-semibold text-[#1f8f4e]">
        <Check className="size-4" strokeWidth={3} /> الإشعارات مفعّلة على هذا الجهاز
      </p>
    );

  const forAdmin = audience === "admin";
  const why = forAdmin ? "ليصلك إشعار فور رفع أي منتسب لإثبات الدفع." : "ليصلك إشعار فور قبول دفعك، فتعرف متى تستلم بطاقتك.";

  return (
    <div className="rounded-3xl border border-gold/40 bg-gold-soft/25 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-gold">
          {state === "denied" ? <BellOff className="size-5" /> : <BellRing className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-ink">{state === "needs-install" ? "ثبّت التطبيق لتصلك الإشعارات" : "فعّل الإشعارات"}</p>
          <p className="mt-0.5 text-sm leading-6 text-ink/60">{why}</p>
        </div>
      </div>

      {state === "off" && (
        <button
          type="button"
          onClick={enable}
          disabled={busy}
          className="mt-4 flex w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-paper transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Bell className="size-5" />}
          تفعيل الإشعارات
        </button>
      )}

      {state === "needs-install" && (
        <div className="mt-4 space-y-3">
          {app.canPrompt ? (
            <button type="button" onClick={() => app.prompt()} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 font-bold text-paper active:scale-[0.98]">
              <Download className="size-5" /> تثبيت التطبيق
            </button>
          ) : (
            <div className="rounded-2xl bg-paper p-3">
              <IosSteps />
            </div>
          )}
          <p className="text-xs text-ink/50">ثم افتح «نادي عكاظ» من الشاشة الرئيسية وفعّل الإشعارات من نفس هذه الصفحة.</p>
        </div>
      )}

      {state === "denied" && (
        <p className="mt-3 rounded-2xl bg-paper p-3 text-xs leading-6 text-ink/65">
          الإشعارات محظورة لهذا الموقع. افتح إعدادات المتصفح ← إعدادات الموقع ← الإشعارات، واسمح لنادي عكاظ، ثم أعد فتح الصفحة.
        </p>
      )}
      {error && <p className="mt-2 text-xs text-sienna">{error}</p>}
    </div>
  );
}
