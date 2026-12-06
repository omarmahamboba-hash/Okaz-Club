"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { emailSchema, findAdmin, generatePassword, passwordSchema, requireAdmin, requirePresident } from "@/lib/auth";
import { authClient, authConfigured } from "@/lib/supabase-auth";
import { supabase } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { announcementSchema, type AnnouncementInput } from "@/lib/announcements";
import { createAnnouncement, deleteAnnouncement, getAnnouncement, updateAnnouncement } from "@/lib/announcements-store";
import { setMemberStatus, type MemberStatus } from "@/lib/registrations";

/* ---------- الدخول ---------- */

export type LoginState = { error?: string; email?: string };

const GENERIC = "البريد أو كلمة المرور غير صحيحة.";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!authConfigured()) return { error: "تسجيل الدخول غير مفعّل على الخادم." };
  const email = emailSchema.safeParse(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!email.success || !password) return { error: GENERIC, email: String(formData.get("email") ?? "") };

  const ip = clientIp(await headers());
  if (!(await rateLimit(`login:${ip}`, 6, 15 * 60_000))) return { error: "محاولات كثيرة. انتظر 15 دقيقة.", email: email.data };

  const sb = await authClient();
  const { data, error } = await sb.auth.signInWithPassword({ email: email.data, password });
  const admin = data.user ? await findAdmin(email.data) : null;
  if (error || !admin || (admin.userId && admin.userId !== data.user?.id)) {
    console.warn("[auth] login refused", {
      reason: error ? `auth: ${error.code ?? error.status} ${error.message}` : !admin ? "not in admins" : "user_id mismatch",
      linked: Boolean((await findAdmin(email.data))?.userId),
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
  if (leader.userId) await supabase!.auth.admin.deleteUser(leader.userId);
  revalidatePath("/admin/team");
}

/* ---------- الإعلانات ---------- */

export type SaveState = { ok?: boolean; error?: string; fieldErrors?: Partial<Record<keyof AnnouncementInput, string>> };

function refresh() {
  revalidatePath("/");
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

export async function updateMemberStatus(id: string, status: MemberStatus) {
  await requireAdmin();
  if (status !== "pending" && status !== "card_delivered") return;
  await setMemberStatus(id, status);
  revalidatePath("/admin/members");
  revalidatePath("/admin");
}
