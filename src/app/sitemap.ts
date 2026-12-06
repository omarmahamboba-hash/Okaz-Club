import type { MetadataRoute } from "next";
import { href, locales } from "@/i18n/config";
import { siteUrl } from "./root";

const pages = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/join", changeFrequency: "monthly", priority: 0.9 },
  { path: "/leaders", changeFrequency: "yearly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
] as const;

/** كل صفحة باللغتين، وكل نسخة تشير إلى أختها */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (lang: (typeof locales)[number], path: string) => `${siteUrl}${href(lang, path)}`;
  return pages.flatMap(({ path, changeFrequency, priority }) =>
    locales.map((lang) => ({
      url: url(lang, path),
      changeFrequency,
      priority: lang === "ar" ? priority : Math.round(priority * 80) / 100,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, url(l, path)])) },
    })),
  );
}
