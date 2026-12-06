"use client";

import { RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/provider";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  return (
    <section className="container-site flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-ink">{t.error.title}</h1>
      <p className="mt-3 text-ink/60">{t.error.text}</p>
      <button
        onClick={reset}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-cream hover:bg-brand-deep"
      >
        <RotateCcw className="size-4" /> {t.error.retry}
      </button>
    </section>
  );
}
