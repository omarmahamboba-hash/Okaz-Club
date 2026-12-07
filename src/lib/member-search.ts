import { nameTokens, normalizeArabic } from "./arabic";

/*
 * بحث القادة في المنتسبين: يفهم ما يُكتب في خانة واحدة.
 *  - اسم (أو جزء منه، بأي إملاء: أحمد/احمد، فاطمة/فاطمه، مع خطأ حرف واحد)
 *  - هاتف (أي جزء من 3 أرقام فأكثر، بمسافات أو بدونها)
 *  - رقم تسلسلي (38 أو 0038 أو #38)
 *  - رمز التحقق المطبوع على البطاقة (ABCD-2345)
 *  - تخصص أو لجنة أو موهبة
 * والأقرب يظهر أولًا.
 */

export type SearchDoc = {
  id: string;
  serial: number;
  phone: string;
  code: string;
  name: string[];
  fullName: string;
  other: string;
};

export function indexMember(m: { id: string; fullName: string; phone: string; department: string; committee: string; level: string; skills?: string | null }, code = ""): SearchDoc {
  return {
    id: m.id,
    serial: Number(m.id),
    phone: m.phone,
    code: code.toUpperCase(),
    name: nameTokens(m.fullName),
    fullName: normalizeArabic(m.fullName),
    other: normalizeArabic(`${m.department} ${m.committee} ${m.level} ${m.skills ?? ""}`),
  };
}

/** خطأ حرف واحد على الأكثر (إضافة أو حذف أو استبدال) */
function nearlyEqual(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export type Match = { score: number; by: "code" | "serial" | "phone" | "name" | "other" };

/** درجة تطابق المنتسب مع ما كُتب (0 = لا يطابق) */
export function matchMember(doc: SearchDoc, raw: string): Match | null {
  const q = raw.trim();
  if (!q) return { score: 1, by: "name" };

  // رمز التحقق: 8 أحرف وأرقام، مع شرطة أو بدونها
  const asCode = q.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^[A-Z0-9]{8}$/.test(asCode) && /[A-Z]/.test(asCode)) return doc.code === asCode ? { score: 1000, by: "code" } : null;

  // أرقام فقط: رقم تسلسلي أو هاتف
  const digits = normalizeArabic(q).replace(/[\s#+\-()]/g, "");
  if (/^\d+$/.test(digits)) {
    const n = Number(digits);
    if (digits.length <= 5 && n === doc.serial) return { score: 900, by: "serial" };
    const phone = digits.replace(/^(00)?222(?=\d{8}$)/, "");
    if (phone.length >= 3 && doc.phone.includes(phone)) return { score: phone.length === 8 ? 950 : 400 + phone.length, by: "phone" };
    return null;
  }

  // نص: كل كلمة مكتوبة يجب أن تطابق شيئًا
  const words = nameTokens(q);
  let score = 0;
  let by: Match["by"] = "name";
  for (const w of words) {
    let best = 0;
    for (const t of doc.name) {
      if (t === w) best = Math.max(best, 100);
      else if (t.startsWith(w)) best = Math.max(best, 70);
      else if (w.length >= 4 && nearlyEqual(t, w)) best = Math.max(best, 50);
      else if (w.length >= 3 && t.includes(w)) best = Math.max(best, 30);
    }
    if (!best && w.length >= 2 && doc.other.includes(w)) {
      best = 15;
      by = "other";
    }
    if (!best) return null;
    score += best;
  }
  if (doc.fullName === words.join(" ")) score += 200; // الاسم كاملًا كما هو
  return { score, by };
}

/** الأسماء المسجّلة أكثر من مرة (قد يكون الشخص نفسه برقمين) */
export function duplicateNames(members: { id: string; fullName: string }[]) {
  const seen = new Map<string, string[]>();
  for (const m of members) {
    const k = normalizeArabic(m.fullName);
    seen.set(k, [...(seen.get(k) ?? []), m.id]);
  }
  const dup = new Map<string, string[]>();
  for (const ids of seen.values()) if (ids.length > 1) for (const id of ids) dup.set(id, ids.filter((x) => x !== id));
  return dup;
}
