"use client";

import { createContext, useContext } from "react";
import { ar, type Dict } from "./dictionaries/ar";
import { href as localHref, type Locale } from "./config";

type I18n = { lang: Locale; t: Dict };

/** القيمة الافتراضية عربية: لوحة القادة لا تلفّها بمزوّد لغة */
const Ctx = createContext<I18n>({ lang: "ar", t: ar });

export function I18nProvider({ lang, dict, children }: { lang: Locale; dict: Dict; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, t: dict }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const { lang, t } = useContext(Ctx);
  return { lang, t, href: (path: string) => localHref(lang, path) };
}
