"use client";

import Link from "next/link";
import { Mark } from "@/components/brand";
import { useI18n } from "@/i18n/provider";

export default function NotFound() {
  const { t, href } = useI18n();
  return (
    <section className="container-site flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <Mark className="h-24 w-auto opacity-80" />
      <h1 className="mt-8 font-display text-3xl font-bold text-ink">{t.notFound.title}</h1>
      <p className="mt-3 text-ink/60">{t.notFound.text}</p>
      <Link href={href("/")} className="mt-8 rounded-full bg-brand px-6 py-3 font-semibold text-cream hover:bg-brand-deep">
        {t.notFound.back}
      </Link>
    </section>
  );
}
