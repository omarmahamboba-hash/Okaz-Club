"use client";

import { forwardRef, useEffect, useRef } from "react";
import { DuneLines, Mark } from "@/components/brand";
import { club } from "@/content/site";
import type { Member } from "@/lib/membership";
import { MemberCard } from "./member-card";

const MAX_TILT = 9; // درجات

type Props = {
  member: Member;
  verified: boolean;
  /** تُشغَّل مرة واحدة: البطاقة تنقلب ويُطبع عليها الختم */
  celebrate: boolean;
};

/**
 * البطاقة الحيّة: تميل مع حركة الهاتف (أو الفأرة)، ويمرّ عليها بريق ذهبي.
 * الإمالة تُكتب مباشرة في متغيرات CSS دون إعادة رسم React، وتتوقف حين تخرج البطاقة من الشاشة.
 * المرجع (ref) يشير إلى البطاقة نفسها فقط، فلا يدخل البريق في الصورة المحفوظة.
 */
export const LivingCard = forwardRef<HTMLDivElement, Props>(function LivingCard({ member, verified, celebrate }, cardRef) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0, ty = 0; // الهدف
    let x = 0, y = 0; // الحالي (يلحق بالهدف بنعومة)
    let base: { b: number; g: number } | null = null;
    let raf = 0;
    let visible = false;

    const loop = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      el.style.setProperty("--rx", `${y.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${x.toFixed(2)}deg`);
      el.style.setProperty("--px", `${(50 + x * 4).toFixed(1)}%`);
      el.style.setProperty("--py", `${(50 - y * 4).toFixed(1)}%`);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.01 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };
    const clamp = (v: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v));

    // الهاتف: ميلان الجهاز، مع اعتبار وضعية الإمساك الأولى «مستقيمة» وانجرافها ببطء
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      base.b += (e.beta - base.b) * 0.015;
      base.g += (e.gamma - base.g) * 0.015;
      tx = clamp((e.gamma - base.g) * 0.6);
      ty = clamp(-(e.beta - base.b) * 0.6);
      kick();
    };

    // الحاسوب: تتبع الفأرة فوق البطاقة
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2 * MAX_TILT);
      ty = clamp(-((e.clientY - r.top) / r.height - 0.5) * 2 * MAX_TILT);
      kick();
    };
    const onLeave = () => {
      tx = ty = 0;
      kick();
    };

    // آيفون يطلب إذنًا للمستشعر: نطلبه عند أول لمسة على البطاقة
    type IOSOrientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
    const needsPermission = typeof (window.DeviceOrientationEvent as IOSOrientation)?.requestPermission === "function";
    const askPermission = async () => {
      try {
        if ((await (DeviceOrientationEvent as IOSOrientation).requestPermission!()) === "granted") {
          window.addEventListener("deviceorientation", onOrient);
        }
      } catch {
        // رفض المستخدم: تبقى البطاقة ثابتة مع البريق
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);

    if (needsPermission) el.addEventListener("click", askPermission, { once: true });
    else window.addEventListener("deviceorientation", onOrient);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("deviceorientation", onOrient);
      el.removeEventListener("click", askPermission);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={stage} lang="ar" dir="rtl" className="living-card mx-auto max-w-md [perspective:1100px]">
      <div className="living-card__tilt relative">
        <div className={`living-card__spin relative [transform-style:preserve-3d] ${celebrate ? "animate-card-flip" : ""}`}>
          {/* الوجه الأمامي */}
          <div className="relative overflow-hidden rounded-2xl shadow-[0_40px_80px_-40px_rgb(71_35_25/0.75)] ring-1 ring-brand/10 [backface-visibility:hidden]">
            <MemberCard ref={cardRef} member={member} verified={verified} stampMotion={celebrate} />
            {/* البريق الذهبي: يتبع الميلان، ويمرّ مرة عند الظهور */}
            <span aria-hidden className="living-card__glare pointer-events-none absolute inset-0" />
            <span aria-hidden className="living-card__sweep pointer-events-none absolute inset-0" />
          </div>

          {/* الوجه الخلفي: يظهر لحظة الانقلاب */}
          <div
            aria-hidden
            className="grain absolute inset-0 grid place-items-center overflow-hidden rounded-2xl bg-[#742c05] text-gold-soft [backface-visibility:hidden] [transform:rotateY(180deg)]"
          >
            <DuneLines className="absolute inset-x-0 bottom-0 h-1/2 w-full text-gold/40" />
            <div className="relative flex flex-col items-center gap-4 text-center">
              <span className="grid size-28 place-items-center rounded-full bg-cream shadow-[0_0_0_6px_rgb(239_186_62/0.35)]">
                <Mark className="h-16 w-auto" />
              </span>
              <p className="font-display text-2xl font-black">{club.name}</p>
              <p className="text-sm font-semibold text-gold-soft/70">{club.motto}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
