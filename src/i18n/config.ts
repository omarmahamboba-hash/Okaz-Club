/**
 * لغات الموقع العام. العربية هي الأصل وروابطها بلا بادئة (/join)،
 * والفرنسية تحت /fr (/fr/join). لوحة القادة بالعربية فقط.
 */
export const locales = ["ar", "fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar";

/** اسم الكعكة التي تحفظ اختيار الزائر للغة */
export const LANG_COOKIE = "okaz-lang";

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (locales as readonly string[]).includes(v);
export const dirOf = (lang: Locale) => (lang === "ar" ? "rtl" : "ltr");

/** وسم التنسيق للتواريخ والأرقام: أرقام لاتينية في اللغتين */
export const intlLocale = (lang: Locale) => (lang === "ar" ? "ar-u-nu-latn" : "fr-FR");

/** يبني رابطًا داخليًا باللغة المطلوبة: href("fr", "/join") → "/fr/join" */
export function href(lang: Locale, path: string) {
  if (!path.startsWith("/")) return path;
  if (lang === defaultLocale) return path;
  if (path === "/") return `/${lang}`;
  if (path.startsWith("/#")) return `/${lang}${path.slice(1)}`;
  return `/${lang}${path}`;
}

/** يزيل بادئة اللغة من المسار: "/fr/join" → "/join" */
export function stripLocale(pathname: string) {
  for (const l of locales) {
    if (pathname === `/${l}`) return "/";
    if (pathname.startsWith(`/${l}/`)) return pathname.slice(l.length + 1);
  }
  return pathname;
}

/**
 * رابط تبديل اللغة: نمرّ عبر /ar أو /fr ليحفظ الخادم الاختيار في كعكة ثم يعيد التوجيه.
 */
export function switchHref(to: Locale, pathname: string, hash = "") {
  const path = stripLocale(pathname);
  return `/${to}${path === "/" ? "" : path}${hash}`;
}
