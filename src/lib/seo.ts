import type { Metadata } from "next";
import { getDict, href, type Locale } from "@/i18n";

/**
 * معاينة الرابط عند مشاركته (واتساب، فيسبوك، X…): صورة + عنوان + تعريف قصير، بلغة الصفحة.
 * تعريف openGraph في صفحة فرعية يستبدل تعريف الجذر كاملًا، لذا نعيد الصورة هنا صراحة.
 * ونعلن النسخة الأخرى من الصفحة لمحركات البحث (hreflang).
 */
export function sharePreview({ lang, title, description, path }: { lang: Locale; title: string; description: string; path: string }): Pick<Metadata, "openGraph" | "twitter" | "alternates"> {
  const t = getDict(lang);
  const url = href(lang, path);
  const image = { url: "/opengraph-image.png", width: 1200, height: 630, alt: t.club.name };
  return {
    alternates: { canonical: url, languages: { ar: href("ar", path), fr: href("fr", path), "x-default": href("ar", path) } },
    openGraph: { type: "website", locale: t.meta.ogLocale, siteName: t.club.name, url, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
