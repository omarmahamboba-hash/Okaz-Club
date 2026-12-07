/**
 * توحيد الكتابة العربية للمقارنة والبحث:
 * «أحمد» = «احمد»، «فاطمة» = «فاطمه»، «مصطفى» = «مصطفي»، وتُهمل الحركات والتطويل والمسافات الزائدة.
 */
export function normalizeArabic(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "") // الحركات والتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const nameTokens = (s: string) => normalizeArabic(s).split(" ").filter(Boolean);

/**
 * هل الاسم المكتوب هو اسم صاحب التسجيل؟
 * يكفي أن يطابق الاسمَ كاملًا، أو أن تكون كلماته (اثنتان على الأقل) كلها من الاسم المسجّل:
 * «محمد ولد أحمد» يطابق «محمد أحمد». لا يكفي الاسم الأول وحده.
 */
export function sameName(entered: string, stored: string) {
  const a = nameTokens(entered);
  const b = nameTokens(stored);
  if (a.length === 0 || b.length === 0) return false;
  if (a.join(" ") === b.join(" ")) return true;
  const contained = (x: string[], y: string[]) => x.length >= 2 && x.every((t) => y.includes(t));
  return contained(a, b) || contained(b, a);
}
