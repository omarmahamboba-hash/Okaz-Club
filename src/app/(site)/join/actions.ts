"use server";

import { headers } from "next/headers";
import { OTHER_DEPARTMENT, membershipSchema, type FieldErrors, type JoinState } from "@/lib/membership";
import { DuplicatePhoneError, saveRegistration } from "@/lib/registrations";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const FIELDS = ["fullName", "department", "departmentOther", "level", "phone", "committee", "skills"] as const;

export async function joinClub(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));

  // فخ للروبوتات: حقل مخفي لا يملؤه البشر
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "error", message: "تعذّر إرسال الطلب." };
  }

  const ip = clientIp(await headers());
  if (!(await rateLimit(`join:${ip}`))) {
    return { status: "error", message: "عدد كبير من المحاولات. حاول بعد قليل.", values };
  }

  const parsed = membershipSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof FieldErrors;
      fieldErrors[k] ??= issue.message;
    }
    // تُعرض مع بقية الأخطاء دفعة واحدة (zod لا يفحصها إلا بعد صحة الحقول الأخرى)
    if (values.department === OTHER_DEPARTMENT && values.departmentOther.trim().length < 3) fieldErrors.departmentOther ??= "اكتب اسم تخصصك";
    return { status: "error", message: "راجع الحقول المحددة.", fieldErrors, values };
  }

  try {
    const member = await saveRegistration(parsed.data);
    return { status: "success", member };
  } catch (e) {
    if (e instanceof DuplicatePhoneError) {
      return {
        status: "error",
        message: "هذا الرقم مسجّل من قبل. تواصل مع فريق الانتساب إن احتجت تعديل بياناتك.",
        fieldErrors: { phone: "الرقم مسجّل مسبقًا" },
        values,
      };
    }
    return { status: "error", message: "التسجيل غير متاح الآن. حاول لاحقًا أو راسلنا عبر واتساب.", values };
  }
}
