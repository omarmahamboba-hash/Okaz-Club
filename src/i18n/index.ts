import { ar, type Dict } from "./dictionaries/ar";
import { fr } from "./dictionaries/fr";
import { membershipFee } from "@/content/site";
import type { Locale } from "./config";

export * from "./config";
export type { Dict };

const dictionaries: Record<Locale, Dict> = { ar, fr };
export const getDict = (lang: Locale): Dict => dictionaries[lang];

/** يملأ القالب: fill("مرحبًا {name}", { name: "سالم" }) */
export function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** «10 أوقيات» / «10 MRU» */
export const feeText = (lang: Locale) => (lang === "ar" ? `${membershipFee.amount} أوقيات` : `${membershipFee.amount} MRU`);

/** تمييز العدد: ٣–١٠ طلاب، ١١–٩٩ طالبًا، ومئة طالب · 1 étudiant, 2 étudiants */
export function studentsWord(lang: Locale, n: number) {
  if (lang === "fr") return n > 1 ? "étudiants" : "étudiant";
  const r = n % 100;
  if (r >= 3 && r <= 10) return "طلاب";
  if (r >= 11) return "طالبًا";
  return "طالب";
}

/** أسماء الخيارات المعروضة (القيمة المحفوظة عربية دائمًا) */
export const label = (map: Record<string, string>, value: string) => map[value] ?? value;

/** علامتا التنصيص بأعراف كل لغة: «نص» · « texte » (بمسافة ضيقة غير قابلة للكسر) */
export const quote = (lang: Locale, text: string) => (lang === "fr" ? `«\u202F${text}\u202F»` : `«${text}»`);
