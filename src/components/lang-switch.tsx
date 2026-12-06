"use client";

import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";
import { href, LANG_COOKIE, stripLocale, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/provider";

/** يحفظ الاختيار (سنة) ثم يفتح الصفحة نفسها باللغة الأخرى */
function useSwitch() {
  const { lang } = useI18n();
  const pathname = usePathname();
  const to: Locale = lang === "ar" ? "fr" : "ar";
  const target = href(to, stripLocale(pathname));
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
    // تحميل كامل: يتغيّر اتجاه الصفحة كلها (rtl ↔ ltr)
    window.location.assign(target + window.location.hash);
  };
  return { to, target, go };
}

/** زر صغير في الرأس: «FR» أو «ع» */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { to, target, go } = useSwitch();
  return (
    <a href={target} onClick={go} hrefLang={to} lang={to} aria-label={t.header.otherLanguage} title={t.header.otherLanguage} className={className}>
      <span className={to === "ar" ? "text-base leading-none" : "text-xs font-extrabold tracking-wide"}>{t.header.otherLanguageShort}</span>
    </a>
  );
}

/** صفّ كامل في قائمة الهاتف */
export function LangRow({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { to, target, go } = useSwitch();
  return (
    <a href={target} onClick={go} hrefLang={to} className={`flex w-full items-center gap-3 ${className}`}>
      <Languages className="size-5 text-ochre" />
      <span className="flex-1">{t.header.language}</span>
      <span lang={to} className="rounded-full bg-sand px-3 py-1 text-sm font-bold text-brand">
        {t.header.otherLanguage}
      </span>
    </a>
  );
}
