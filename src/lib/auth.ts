import "server-only";
import { cache } from "react";
import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabase } from "./db";
import { authClient, authConfigured, missingAuthVars } from "./supabase-auth";

/**
 * حسابات القادة خاصة بالنادي: الرئيس ينشئ لكل قائد حسابًا (بريد + كلمة مرور يولّدها النظام).
 * لا تسجيل ذاتي، ولا Google، ولا روابط بريد. التحقق يتم عبر Supabase Auth،
 * والصلاحية من جدول admins.
 */

export type AdminRole = "president" | "leader";
export type Admin = { email: string; name: string | null; role: AdminRole; userId: string | null; createdAt?: string };

export { authConfigured, missingAuthVars };

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("البريد الإلكتروني غير صحيح."));

export const passwordSchema = z.string().min(10, "كلمة المرور 10 أحرف على الأقل.").max(72, "كلمة المرور طويلة جدًا.");

type Row = { email: string; name: string | null; role: AdminRole; user_id: string | null; created_at?: string };
const fromRow = (r: Row): Admin => ({ email: r.email, name: r.name, role: r.role, userId: r.user_id, createdAt: r.created_at });

export async function findAdmin(email: string): Promise<Admin | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("admins").select("email, name, role, user_id").eq("email", email.toLowerCase()).maybeSingle();
  if (error) {
    console.error("[auth] admins lookup failed", error.message);
    return null;
  }
  return data ? fromRow(data as Row) : null;
}

/** القائد الحالي، أو null. getUser يتحقق من الجلسة لدى Supabase نفسه. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (!authConfigured()) return null;
  const sb = await authClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user?.email) return null;
  const admin = await findAdmin(user.email);
  // الحساب يجب أن يكون هو نفسه المربوط بالقائد. صف بلا حساب مربوط لا يفتح اللوحة لأحد،
  // وإلا لدخل أي حساب Supabase يحمل البريد نفسه
  if (!admin?.userId || admin.userId !== user.id) return null;
  return admin;
});

export async function isAdmin() {
  return (await getAdmin()) !== null;
}

/** يُستدعى في كل صفحة وإجراء خاص بالقادة */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function requirePresident() {
  const admin = await requireAdmin();
  if (admin.role !== "president") redirect("/admin");
  return admin;
}

export async function listAdmins(): Promise<Admin[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("admins").select("email, name, role, user_id, created_at").order("created_at");
  if (error) throw new Error(error.message);
  return (data as Row[]).map(fromRow);
}

// بلا أحرف ملتبسة (0/O، 1/l/I)
const CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** كلمة مرور قوية سهلة النقل: xxxx-xxxx-xxxx */
export function generatePassword() {
  const part = () => Array.from({ length: 4 }, () => CHARS[randomInt(CHARS.length)]).join("");
  return `${part()}-${part()}-${part()}`;
}
