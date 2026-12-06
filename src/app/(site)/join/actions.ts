"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { OTHER_DEPARTMENT, membershipSchema, type FieldErrors, type JoinState } from "@/lib/membership";
import { AccessDeniedError, DuplicatePhoneError, attachProof, getProgress, saveRegistration, type MemberProgress } from "@/lib/registrations";
import { notifyAdmins, saveSubscription, subscriptionSchema } from "@/lib/push";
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

/* ---------- بعد التسجيل: إثبات الدفع والمتابعة ---------- */

const MAX_PROOF = 3 * 1024 * 1024;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type ProgressResult = { ok: true; progress: MemberProgress } | { ok: false; error: string; gone?: boolean };

/** حالة طلب المنتسب (بمفتاحه المحفوظ في هاتفه) */
export async function fetchProgress(id: string, token: string): Promise<ProgressResult> {
  try {
    return { ok: true, progress: await getProgress(String(id), String(token)) };
  } catch (e) {
    if (e instanceof AccessDeniedError) return { ok: false, error: "تعذّر التحقق من طلبك.", gone: true };
    return { ok: false, error: "تعذّر الاتصال. حاول بعد قليل." };
  }
}

/** رفع لقطة شاشة التحويل */
export async function uploadProof(formData: FormData): Promise<ProgressResult> {
  const id = String(formData.get("id") ?? "");
  const token = String(formData.get("token") ?? "");
  const file = formData.get("proof");

  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "اختر صورة التحويل أولًا." };
  if (!PROOF_TYPES.includes(file.type)) return { ok: false, error: "الملف يجب أن يكون صورة (JPG أو PNG)." };
  if (file.size > MAX_PROOF) return { ok: false, error: "الصورة كبيرة جدًا (3 ميغابايت كحد أقصى)." };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`proof:${ip}`, 10, 60 * 60_000))) return { ok: false, error: "محاولات كثيرة. حاول بعد قليل." };

  try {
    const { member } = await attachProof(id, token, file);
    if (member.status === "review") {
      // إشعار القادة بعد إرسال الرد، فلا ينتظر المنتسب
      after(() =>
        notifyAdmins({
          title: "إثبات دفع جديد",
          body: `${member.fullName} (#${member.id}) رفع إثبات دفع الرسوم.`,
          url: "/admin/payments",
          tag: "payments",
        }),
      );
    }
    return { ok: true, progress: { status: member.status, reviewNote: member.reviewNote, proofUploadedAt: member.proofUploadedAt } };
  } catch (e) {
    if (e instanceof AccessDeniedError) return { ok: false, error: "تعذّر التحقق من طلبك. راسل فريق الانتساب.", gone: true };
    return { ok: false, error: "تعذّر رفع الصورة الآن. حاول بعد قليل." };
  }
}

/** تفعيل إشعارات المنتسب على هذا الجهاز */
export async function subscribeMember(id: string, token: string, sub: unknown): Promise<{ ok: boolean }> {
  const parsed = subscriptionSchema.safeParse(sub);
  if (!parsed.success) return { ok: false };
  try {
    await getProgress(String(id), String(token)); // يتحقق من المفتاح
    await saveSubscription(parsed.data, { memberId: String(id) });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
