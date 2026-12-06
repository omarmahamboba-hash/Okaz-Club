import Image from "next/image";
import Link from "next/link";
import { club } from "@/content/site";
import type { Dict } from "@/i18n";

/** الشعار الكامل (الخريطة + الاسم) من ملف SVG الرسمي */
export function Logo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/okaz-logo.svg"
      alt={club.name}
      width={642}
      height={832}
      priority={priority}
      unoptimized
      className={className}
    />
  );
}

/** علامة الخريطة فقط — للمساحات الصغيرة */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <Image src="/brand/okaz-mark.svg" alt="" aria-hidden width={642} height={699} unoptimized className={className} />
  );
}

/** الاسم والكلية بلغة الصفحة؛ home رابط الرئيسية بلغتها */
export function BrandLink({ tone = "dark", t, home = "/" }: { tone?: "dark" | "light"; t: Dict; home?: string }) {
  return (
    <Link href={home} className="group flex items-center gap-3" aria-label={t.header.homeLink}>
      <span
        className={`grid size-12 place-items-center rounded-full ring-1 transition-transform duration-500 group-hover:-rotate-3 ${
          tone === "light" ? "bg-cream ring-gold/50" : "bg-cream ring-brand/20"
        }`}
      >
        <Mark className="h-8 w-auto" />
      </span>
      <span className="leading-tight">
        <span className={`block font-display text-[1.05rem] font-bold ${tone === "light" ? "text-cream" : "text-ink"}`}>
          {t.club.name}
        </span>
        <span className={`block text-xs ${tone === "light" ? "text-gold-soft/80" : "text-brand/80"}`}>{t.club.faculty}</span>
      </span>
    </Link>
  );
}

/** خطوط الكثبان — مستوحاة من تموجات الرمل في الشعار */
const duneLine = (i: number) =>
  `M-20 ${150 + i * 18} C 200 ${90 + i * 18}, 380 ${210 + i * 16}, 620 ${150 + i * 17} S 1000 ${100 + i * 19}, 1220 ${160 + i * 17}`;

function DunePaths({ only, crisp = false }: { only?: (i: number) => boolean; crisp?: boolean }) {
  return Array.from({ length: 14 }, (_, i) =>
    only && !only(i) ? null : <path key={i} d={duneLine(i)} stroke="currentColor" strokeWidth={1} opacity={0.35 - i * 0.018} vectorEffect={crisp ? "non-scaling-stroke" : undefined} />,
  );
}

/** طبقات الحركة: كل ثلث من الخطوط ينجرف بسرعة مختلفة، فتبدو الرمال وكأن الريح تحرّكها */
const DUNE_LAYERS = [
  { d: "19s", delay: "0s" },
  { d: "26s", delay: "-9s" },
  { d: "33s", delay: "-17s" },
];

export function DuneLines({ className = "", animated = false }: { className?: string; animated?: boolean }) {
  if (!animated) {
    return (
      <svg viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden className={className} fill="none">
        <DunePaths />
      </svg>
    );
  }
  return (
    <div aria-hidden className={`dune-parallax ${className}`}>
      {DUNE_LAYERS.map((layer, k) => (
        <svg
          key={k}
          viewBox="0 0 1200 400"
          preserveAspectRatio="none"
          fill="none"
          className="dune-layer absolute inset-y-0 -left-[4%] h-full w-[108%]"
          style={{ "--dune-d": layer.d, "--dune-delay": layer.delay } as React.CSSProperties}
        >
          <DunePaths only={(i) => i % 3 === k} crisp />
        </svg>
      ))}
    </div>
  );
}

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.44-9.44 9.44m8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.3 11.3 0 0 0 5.36 1.37h.01c6.26 0 11.36-5.1 11.37-11.37a11.3 11.3 0 0 0-3.33-8.04" />
    </svg>
  );
}
