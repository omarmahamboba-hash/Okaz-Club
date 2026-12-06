"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { intlLocale, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/provider";

function relative(iso: string, lang: Locale, now: string) {
  const rtf = new Intl.RelativeTimeFormat(intlLocale(lang), { numeric: "auto" });
  const diff = new Date(iso).getTime() - Date.now();
  const hours = Math.round(diff / 3600_000);
  if (Math.abs(hours) < 1) return now;
  if (Math.abs(hours) < 24) return rtf.format(hours, "hour");
  return rtf.format(Math.round(diff / 86400_000), "day");
}

/** يُحسب في المتصفح لتبقى الصفحة ثابتة وسريعة */
export function RelativeWhen({ iso }: { iso: string }) {
  const { lang, t } = useI18n();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(relative(iso, lang, t.announcements.now)), [iso, lang, t]);
  return <span className="font-semibold">{text ?? " "}</span>;
}

export function ShareButton({ id, title, className = "" }: { id: string; title: string; className?: string }) {
  const { t, href } = useI18n();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}${href("/")}#a-${id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(`${title}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* أُلغيت المشاركة */
    }
  }

  return (
    <button type="button" onClick={share} aria-label={t.announcements.shareAnnouncement} title={copied ? t.announcements.linkCopied : t.announcements.share} className={`grid size-10 place-items-center rounded-full transition ${className}`}>
      {copied ? <Check className="size-[1.1rem]" /> : <Share2 className="size-[1.1rem]" />}
    </button>
  );
}
