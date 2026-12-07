"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { OTHER_DEPARTMENT, membershipSchema, normalizePhone, type FieldErrors, type JoinState, type Member } from "@/lib/membership";
import { AccessDeniedError, DuplicatePhoneError, attachProof, findByPhone, getProgress, saveRegistration, type MemberProgress, type MemberRecord } from "@/lib/registrations";
import { cardCode } from "@/lib/card-code";
import { sameName } from "@/lib/arabic";
import { notifyAdmins, saveSubscription, subscriptionSchema } from "@/lib/push";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const FIELDS = ["fullName", "department", "departmentOther", "level", "phone", "committee", "skills"] as const;

export async function joinClub(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));

  // فخ للروبوتات: حقل مخفي لا يملؤه البشر
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "error", message: "form_bot" };
  }

  const ip = clientIp(await headers());
  if (!(await rateLimit(`join:${ip}`))) {
    return { status: "error", message: "form_rate", values };
  }

  const parsed = membershipSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof FieldErrors;
      fieldErrors[k] ??= issue.message;
    }
    // تُعرض مع بقية الأخطاء دفعة واحدة (zod لا يفحصها إلا بعد صحة الحقول الأخرى)
    if (values.department === OTHER_DEPARTMENT && values.departmentOther.trim().length < 3) fieldErrors.departmentOther ??= "other_required";
    return { status: "error", message: "form_check", fieldErrors, values };
  }

  try {
    const member = await saveRegistration(parsed.data);
    return { status: "success", member: { ...member, code: await cardCode(member.id) } };
  } catch (e) {
    if (e instanceof DuplicatePhoneError) {
      // انتساب واحد لكل شخص: إن كان الاسم اسمه نعرض بطاقته، وإلا فالرقم لغيره
      const existing = await findByPhone(parsed.data.phone).catch(() => null);
      if (existing && sameName(parsed.data.fullName, existing.fullName)) return { status: "existing", member: await publicCard(existing) };
      return { status: "error", message: "form_duplicate", fieldErrors: { phone: "phone_taken" }, values };
    }
    return { status: "error", message: "form_unavailable", values };
  }
}

/** بطاقة المنتسب كما تُعرض له (بلا مفتاح المتابعة) */
async function publicCard(m: MemberRecord): Promise<Member & { code: string }> {
  return {
    id: m.id,
    fullName: m.fullName,
    department: m.department,
    level: m.level,
    phone: m.phone,
    committee: m.committee,
    skills: "",
    createdAt: m.createdAt,
    memberStatus: m.status,
    code: await cardCode(m.id),
  };
}

/** «سجّلت من قبل؟»: استرجاع البطاقة على جهاز جديد بالرقم والاسم معًا */
export async function recoverCard(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const fullName = String(formData.get("fullName") ?? "").trim();
  const values = { phone: String(formData.get("phone") ?? ""), fullName };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`recover:${ip}`, 6, 15 * 60_000))) return { status: "error", message: "form_rate", values };
  if (!/^[234]\d{7}$/.test(phone)) return { status: "error", message: "form_check", fieldErrors: { phone: "phone" }, values };
  if (fullName.length < 5) return { status: "error", message: "form_check", fieldErrors: { fullName: "name_short" }, values };

  try {
    const m = await findByPhone(phone);
    // رسالة واحدة للحالتين: لا نكشف إن كان الرقم مسجّلًا لمن لا يعرف الاسم
    if (!m || !sameName(fullName, m.fullName)) return { status: "error", message: "recover_not_found", values };
    return { status: "existing", member: await publicCard(m) };
  } catch {
    return { status: "error", message: "form_unavailable", values };
  }
}

/* ---------- بعد التسجيل: إثبات الدفع والمتابعة ---------- */

const MAX_PROOF = 3 * 1024 * 1024;
const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type ProgressResult = { ok: true; progress: MemberProgress; code?: string } | { ok: false; error: string; gone?: boolean };

/** حالة طلب المنتسب (بمفتاحه المحفوظ في هاتفه) */
export async function fetchProgress(id: string, token: string): Promise<ProgressResult> {
  try {
    const progress = await getProgress(String(id), String(token));
    return { ok: true, progress, code: await cardCode(String(id)).catch(() => undefined) };
  } catch (e) {
    if (e instanceof AccessDeniedError) return { ok: false, error: "progress_denied", gone: true };
    return { ok: false, error: "progress_offline" };
  }
}

/** رفع لقطة شاشة التحويل */
export async function uploadProof(formData: FormData): Promise<ProgressResult> {
  const id = String(formData.get("id") ?? "");
  const token = String(formData.get("token") ?? "");
  const file = formData.get("proof");

  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "proof_missing" };
  if (!PROOF_TYPES.includes(file.type)) return { ok: false, error: "proof_type" };
  if (file.size > MAX_PROOF) return { ok: false, error: "proof_size" };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`proof:${ip}`, 10, 60 * 60_000))) return { ok: false, error: "proof_rate" };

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
    if (e instanceof AccessDeniedError) return { ok: false, error: "proof_denied", gone: true };
    return { ok: false, error: "proof_failed" };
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
