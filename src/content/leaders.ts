/**
 * المكتب التنفيذي — من منشور "تشكيلة المكتب التنفيذي لنادي عكاظ الثقافي" (اللجنة الإعلامية، 13/07/2026).
 * الصور في public/leaders/ (تُقص من المنشور بالأمر: node scripts/crop-leaders.mjs).
 * من لم تُنشر صورته يظهر بالحرف الأول من اسمه.
 */

export type Leader = {
  role: string;
  name: string;
  photo?: string;
};

export const president: Leader = { role: "الرئيس", name: "عثمان بسيف", photo: "/leaders/president.webp" };

export const bureau: Leader[] = [
  { role: "النائب الأول", name: "السالكة البي" },
  { role: "النائب الثاني", name: "المحجوب أحمد داده", photo: "/leaders/vice-2.webp" },
  { role: "الأمين العام", name: "البكاي أحمدون", photo: "/leaders/secretary-general.webp" },
];

export const officers: Leader[] = [
  { role: "مسؤول الثقافة", name: "اخيارهم نوح الفاضل", photo: "/leaders/culture.webp" },
  { role: "مسؤول الإعلام", name: "أحمد سيدي", photo: "/leaders/media.webp" },
  { role: "مسؤول العلاقات", name: "أمان عالي الطالب جدو", photo: "/leaders/relations.webp" },
  { role: "مسؤول التنظيم", name: "داداه المختار", photo: "/leaders/organization.webp" },
  { role: "مسؤولة الانتساب", name: "عيشة عثمان محمدو" },
  { role: "مسؤولة المالية", name: "أمامة محمد الأمين" },
];

export const allLeaders = [president, ...bureau, ...officers];
