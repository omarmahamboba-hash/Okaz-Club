"use client";

import { useEffect, useRef } from "react";

/** ألوان الهوية: ذهب الريشة، ورمل الكثيب، وبنّي الإطار */
const COLORS = ["#efba3e", "#f7dc94", "#cc6c37", "#a9512e", "#883a09", "#9f5e11", "#fbfaf8"];
const DURATION = 2400;

type Piece = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; vr: number; tilt: number; vt: number; color: string; round: boolean };

/**
 * احتفال قصير بالقصاصات الذهبية والبنية مع اهتزازة خفيفة.
 * لوحة رسم واحدة تُزال بعد ثانيتين ونصف، ولا شيء لمن يفضّل تقليل الحركة.
 * غيّر `fire` (رقم متزايد) لإطلاق دفعة جديدة.
 */
export function Confetti({ fire, vibrate = true }: { fire: number; vibrate?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!fire || !c) return;
    // الاهتزاز مسموح فقط بعد أن يلمس الزائر الصفحة
    if (vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.([18, 40, 26]);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    c.hidden = false;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    ctx.scale(dpr, dpr);

    // دفعتان من أعلى الجانبين نحو الوسط، وكمية تناسب حجم الشاشة
    const count = Math.round(Math.min(160, Math.max(90, W / 5)));
    const pieces: Piece[] = Array.from({ length: count }, (_, i) => {
      const fromRight = i % 2 === 0;
      return {
        x: fromRight ? W + 10 : -10,
        y: H * (0.28 + Math.random() * 0.12),
        vx: (fromRight ? -1 : 1) * (2 + Math.random() * 6) * Math.max(1, W / 700),
        vy: -(7 + Math.random() * 9),
        w: 6 + Math.random() * 6,
        h: 9 + Math.random() * 9,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.35,
        tilt: Math.random() * Math.PI,
        vt: 0.08 + Math.random() * 0.12,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.22,
      };
    });

    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = t > DURATION - 600 ? Math.max(0, (DURATION - t) / 600) : 1;
      for (const p of pieces) {
        p.vy += 0.28; // جاذبية
        p.vx *= 0.985; // مقاومة الهواء
        p.vy *= 0.985;
        p.x += p.vx + Math.sin(p.tilt) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        p.tilt += p.vt;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // انقلاب القصاصة في الهواء: تضيق وتتسع
          ctx.fillRect(-p.w / 2, (-p.h / 2) * Math.cos(p.tilt), p.w, p.h * Math.cos(p.tilt));
        }
        ctx.restore();
      }
      if (t < DURATION) raf = requestAnimationFrame(frame);
      else c.hidden = true;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      c.hidden = true;
    };
  }, [fire, vibrate]);

  return <canvas ref={canvas} hidden aria-hidden className="pointer-events-none fixed inset-0 z-[90] size-full" />;
}
