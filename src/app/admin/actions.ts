"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { emailSchema, findAdmin, generatePassword, passwordSchema, requireAdmin, requirePresident } from "@/lib/auth";
import { authClient, authConfigured, missingAuthVars } from "@/lib/supabase-auth";
import { supabase } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { announcementSchema, type AnnouncementInput } from "@/lib/announcements";
import { createAnnouncement, deleteAnnouncement, getAnnouncement, updateAnnouncement } from "@/lib/announcements-store";
import { after } from "next/server";
import { feeText } from "@/content/site";
import { reviewPayment, setDelivered } from "@/lib/registrations";
import { notifyMember, removeAdminSubscriptions, saveSubscription, subscriptionSchema } from "@/lib/push";
import { updateSettings } from "@/lib/settings";

/* ---------- الدخول ---------- */

export type LoginState = { error?: string; email?: string };

const GENERIC = "البريد أو كلمة المرور غير صحيحة.";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!authConfigured()) return { error: `تسجيل الدخول غير مفعّل على الخادم: ينقص ${missingAuthVars().join("، ")}.` };
  const email = emailSchema.safeParse(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return { error: GENERIC, email: String(formData.get("email") ?? "") };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`login:${ip}`, 6, 15 * 60_000))) return { error: "محاولات كثيرة. انتظر 15 دقيقة.", email: email.data };

  const sb = await authClient();
  const { data, error } = await sb.auth.signInWithPassword({ email: email.data, password });
  const admin = data.user ? await findAdmin(email.data) : null;
  if (error || !admin?.userId || admin.userId !== data.user?.id) {
    console.warn("[auth] login refused", {
      reason: error ? `auth: ${error.code ?? error.status} ${error.message}` : !admin ? "not in admins" : !admin.userId ? "admin row not linked" : "user_id mismatch",
    });
    if (data.session) await sb.auth.signOut();
    return { error: GENERIC, email: email.data };
  }
  redirect("/admin");
}

export async function logout() {
  if (authConfigured()) await (await authClient()).auth.signOut();
  redirect("/admin/login");
}

/* ---------- حسابي ---------- */

export type PasswordState = { ok?: boolean; error?: string };

export async function changePassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const me = await requireAdmin();
  const current = String(formData.get("current") ?? "");
  const next = passwordSchema.safeParse(formData.get("next") ?? "");
  if (!next.success) return { error: next.error.issues[0].message };
  if (next.data !== formData.get("confirm")) return { error: "كلمتا المرور غير متطابقتين." };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`pw:${ip}`, 5, 15 * 60_000))) return { error: "محاولات كثيرة. انتظر 15 دقيقة." };

  const sb = await authClient();
  // التحقق من كلمة المرور الحالية قبل تغييرها
  const check = await sb.auth.signInWithPassword({ email: me.email, password: current });
  if (check.error) return { error: "كلمة المرور الحالية غير صحيحة." };
  const { error } = await sb.auth.updateUser({ password: next.data });
  if (error) return { error: "تعذّر التغيير. اختر كلمة مرور أقوى." };
  return { ok: true };
}

/* ---------- الفريق (للرئيس فقط) ---------- */

export type TeamState = { error?: string; created?: { email: string; name: string | null; password: string } };

export async function addLeader(_prev: TeamState, formData: FormData): Promise<TeamState> {
  const me = await requirePresident();
  const email = emailSchema.safeParse(formData.get("email") ?? "");
  if (!email.success) return { error: "البريد الإلكتروني غير صحيح." };
  const name = String(formData.get("name") ?? "").trim().slice(0, 60) || null;
  if (await findAdmin(email.data)) return { error: "هذا البريد مضاف مسبقًا." };

  const password = generatePassword();
  const { data, error } = await supabase!.auth.admin.createUser({
    email: email.data,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error || !data.user) {
    console.error("[team] createUser failed", error?.message);
    return { error: error?.message.includes("already") ? "يوجد حساب بهذا البريد مسبقًا." : "تعذّر إنشاء الحساب." };
  }

  const { error: insertError } = await supabase!
    .from("admins")
    .insert({ email: email.data, name, role: "leader", user_id: data.user.id, added_by: me.email });
  if (insertError) {
    await supabase!.auth.admin.deleteUser(data.user.id);
    return { error: "تعذّر الحفظ. حاول مرة أخرى." };
  }
  revalidatePath("/admin/team");
  return { created: { email: email.data, name, password } };
}

export async function resetLeaderPassword(email: string): Promise<TeamState> {
  await requirePresident();
  const leader = await findAdmin(email);
  if (!leader || leader.role !== "leader" || !leader.userId) return { error: "الحساب غير موجود." };
  const password = generatePassword();
  const { error } = await supabase!.auth.admin.updateUserById(leader.userId, { password });
  if (error) return { error: "تعذّر إعادة التعيين." };
  return { created: { email: leader.email, name: leader.name, password } };
}

export async function removeLeader(email: string) {
  await requirePresident();
  const leader = await findAdmin(email);
  // لا يُحذف الرئيس من هنا
  if (!leader || leader.role !== "leader") return;
  await supabase!.from("admins").delete().eq("email", leader.email).eq("role", "leader");
  await removeAdminSubscriptions(leader.email); // لا تصله إشعارات المنتسبين بعد خروجه
  if (leader.userId) await supabase!.auth.admin.deleteUser(leader.userId);
  revalidatePath("/admin/team");
}

/* ---------- الإعلانات ---------- */

export type SaveState = { ok?: boolean; error?: string; fieldErrors?: Partial<Record<keyof AnnouncementInput, string>> };

function refresh() {
  revalidatePath("/[lang]", "page"); // الرئيسية باللغتين
  revalidatePath("/admin");
  revalidatePath("/admin/announcements");
}

export async function saveAnnouncement(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();
  const parsed = announcementSchema.safeParse({
    kind: formData.get("kind"),
    title: String(formData.get("title") ?? ""),
    body: String(formData.get("body") ?? ""),
    startsAt: String(formData.get("startsAt") ?? ""),
    location: String(formData.get("location") ?? ""),
    linkUrl: String(formData.get("linkUrl") ?? ""),
    linkLabel: String(formData.get("linkLabel") ?? ""),
    pinned: formData.get("pinned") === "on",
    published: formData.get("published") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: SaveState["fieldErrors"] = {};
    for (const i of parsed.error.issues) fieldErrors[i.path[0] as keyof AnnouncementInput] ??= i.message;
    return { error: "راجع الحقول.", fieldErrors };
  }

  const id = String(formData.get("id") ?? "");
  try {
    if (id) await updateAnnouncement(id, parsed.data);
    else await createAnnouncement(parsed.data);
  } catch {
    return { error: "تعذّر الحفظ. حاول مرة أخرى." };
  }
  refresh();
  return { ok: true };
}

export async function togglePublished(id: string) {
  await requireAdmin();
  const a = await getAnnouncement(id);
  if (a) await updateAnnouncement(id, { published: !a.published });
  refresh();
}

export async function togglePinned(id: string) {
  await requireAdmin();
  const a = await getAnnouncement(id);
  if (a) await updateAnnouncement(id, { pinned: !a.pinned });
  refresh();
}

export async function removeAnnouncement(id: string) {
  await requireAdmin();
  await deleteAnnouncement(id);
  refresh();
}

/* ---------- المنتسبون ---------- */

function refreshMembers() {
  revalidatePath("/admin/members");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}

/** تسليم البطاقة أو التراجع عنه */
export async function markDelivered(id: string, delivered: boolean) {
  const admin = await requireAdmin();
  await setDelivered(String(id), Boolean(delivered), admin.email);
  refreshMembers();
}

export type ReviewResult = { ok: boolean; error?: string };

/** قبول إثبات الدفع: يصل المنتسب إشعار ليستلم بطاقته */
export async function approvePayment(id: string): Promise<ReviewResult> {
  const admin = await requireAdmin();
  const m = await reviewPayment(String(id), "approve", admin.email).catch(() => null);
  if (!m) return { ok: false, error: "تعذّر الحفظ. حاول مجددًا." };
  after(() =>
    notifyMember(m.id, {
      title: "تم قبول انتسابك 🎉",
      body: `مرحبًا ${m.fullName.split(" ")[0]}، تأكّد دفعك. بطاقتك رقم ${m.id} جاهزة للاستلام في الكلية.`,
      url: "/join",
      tag: "membership",
    }),
  );
  refreshMembers();
  return { ok: true };
}

/** رفض الإثبات مع السبب: يعود الطلب للمنتسب ليرفع صورة صحيحة */
export async function rejectPayment(id: string, note: string): Promise<ReviewResult> {
  const admin = await requireAdmin();
  const reason = String(note ?? "").trim().slice(0, 120);
  const m = await reviewPayment(String(id), "reject", admin.email, reason).catch(() => null);
  if (!m) return { ok: false, error: "تعذّر الحفظ. حاول مجددًا." };
  after(() =>
    notifyMember(m.id, {
      title: "إثبات الدفع يحتاج تصحيحًا",
      body: `${m.reviewNote} ارفع صورة جديدة لتحويل ${feeText}.`,
      url: "/join",
      tag: "membership",
    }),
  );
  refreshMembers();
  return { ok: true };
}

/** تفعيل إشعارات القائد على هذا الجهاز */
export async function subscribeAdmin(sub: unknown): Promise<{ ok: boolean }> {
  const admin = await requireAdmin();
  const parsed = subscriptionSchema.safeParse(sub);
  if (!parsed.success) return { ok: false };
  await saveSubscription(parsed.data, { adminEmail: admin.email });
  return { ok: true };
}

/* ---------- إعدادات الموقع ---------- */

/** إظهار عدّاد المنتسبين في الصفحة الرئيسية أو إخفاؤه */
export async function setMemberCounter(show: boolean): Promise<{ ok: boolean }> {
  await requireAdmin();
  try {
    await updateSettings({ showMemberCounter: Boolean(show) });
  } catch {
    return { ok: false };
  }
  revalidatePath("/[lang]", "page"); // الرئيسية باللغتين
  revalidatePath("/admin");
  return { ok: true };
}
