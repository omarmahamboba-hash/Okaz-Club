import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import type { Dict, Locale } from "@/i18n";

/*
 * ما يشترك فيه الجذران: الموقع العام ([lang]/layout) ولوحة القادة (admin/layout).
 */

// Cairo: خط مستدير واضح حتى في الأحجام الصغيرة، للعربية واللاتينية معًا
export const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-cairo", display: "swap" });

/** العنوان الكامل للموقع: ضروري لظهور الصورة عند مشاركة الروابط */
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  "http://localhost:3000";

export const shareImage = { url: "/opengraph-image.png", width: 1200, height: 630 };

export function rootMetadata(t: Dict, lang: Locale): Metadata {
  return {
    metadataBase: new URL(siteUrl),
    applicationName: t.club.name,
    appleWebApp: { capable: true, title: t.club.appName, statusBarStyle: "default" },
    formatDetection: { telephone: false },
    icons: { icon: "/icon.png", apple: "/apple-icon.png" },
    title: { default: `${t.club.name} — ${t.club.faculty}`, template: `%s | ${t.club.name}` },
    description: t.club.description,
    alternates: { canonical: lang === "ar" ? "/" : "/fr", languages: { ar: "/", fr: "/fr", "x-default": "/" } },
    openGraph: {
      type: "website",
      locale: t.meta.ogLocale,
      alternateLocale: lang === "ar" ? "fr_FR" : "ar_MR",
      siteName: t.club.name,
      title: t.club.name,
      description: t.club.description,
      images: [{ ...shareImage, alt: t.club.name }],
    },
    twitter: { card: "summary_large_image", title: t.club.name, description: t.club.description, images: [shareImage.url] },
  };
}

/* لون شريط الحالة يتبع الوضع (يحدّثه زر الوضع الليلي أيضًا) */
export const rootViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#883a09" },
    { media: "(prefers-color-scheme: dark)", color: "#16100c" },
  ],
  viewportFit: "cover",
};
