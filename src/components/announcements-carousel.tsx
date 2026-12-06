"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fill } from "@/i18n";
import { useI18n } from "@/i18n/provider";

const INTERVAL = 6000;

/**
 * شريط إعلانات متحرك (كنشرة الأخبار): إعلان واحد بعرض الشاشة، ينتقل تلقائيًا كل 6 ثوانٍ.
 * يتوقف عند اللمس أو مرور الفأرة أو إخفاء الصفحة، ويحترم تفضيل «تقليل الحركة».
 * السحب باليد يعمل طبيعيًا لأنه مبني على التمرير الأفقي (scroll-snap).
 */
export function AnnouncementsCarousel({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const slides = Children.toArray(children);
  const count = slides.length;
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    const vis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      mq.removeEventListener("change", on);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el || !count) return;
      const next = (i + count) % count;
      const slide = el.children[next] as HTMLElement | undefined;
      // التمرير داخل الشريط فقط، دون تحريك الصفحة
      const first = el.children[0] as HTMLElement;
      // الفرق عن الشريحة الأولى يعمل في الاتجاهين (RTL يجعل القيم سالبة)
      if (slide) el.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior: reduced ? "auto" : "smooth" });
      setIndex(next);
    },
    [count, reduced],
  );

  // معرفة الإعلان الظاهر عند السحب اليدوي
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setIndex(Array.prototype.indexOf.call(el.children, e.target));
      },
      { root: el, threshold: 0.6 },
    );
    for (const c of Array.from(el.children)) io.observe(c);
    return () => io.disconnect();
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, reduced, count, go]);

  if (count === 0) return null;

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription={t.announcements.carousel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 2500)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={track}
        className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <div key={i} className="w-full shrink-0 snap-center" aria-hidden={i !== index} inert={i !== index ? true : undefined}>
            {s}
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-between gap-4">
          {/* مؤشرات تمتلئ مع الوقت، كالقصص */}
          <div className="flex flex-1 gap-1.5" role="tablist" aria-label={t.nav.announcements}>
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={fill(t.announcements.slideOf, { i: i + 1, n: count })}
                onClick={() => go(i)}
                className="group relative h-6 flex-1 touch-manipulation sm:max-w-20"
              >
                <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-brand/15">
                  <span
                    key={i === index ? `on-${index}-${paused}` : "off"}
                    className={`block h-full rounded-full bg-brand ${i < index ? "w-full" : i === index ? (paused || reduced ? "w-full" : "animate-[fill_linear_both] w-0") : "w-0"}`}
                    style={i === index && !paused && !reduced ? { animationDuration: `${INTERVAL}ms` } : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" aria-label={t.announcements.previous} onClick={() => go(index - 1)} className="grid size-10 touch-manipulation place-items-center rounded-full border border-brand/15 text-ink/70 transition hover:bg-sand active:scale-95">
              <ChevronRight className="size-5 ltr:-scale-x-100" />
            </button>
            <button type="button" aria-label={t.announcements.next} onClick={() => go(index + 1)} className="grid size-10 touch-manipulation place-items-center rounded-full border border-brand/15 text-ink/70 transition hover:bg-sand active:scale-95">
              <ChevronLeft className="size-5 ltr:-scale-x-100" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
