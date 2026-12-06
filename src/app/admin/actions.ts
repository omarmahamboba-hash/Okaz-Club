"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { announcementSchema, type AnnouncementInput } from "@/lib/announcements";
import { createAnnouncement, deleteAnnouncement, getAnnouncement, updateAnnouncement } from "@/lib/announcements-store";
import { setMemberStatus, type MemberStatus } from "@/lib/registrations";

/* ---------- الدخول ---------- */

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const ip = clientIp(await headers());
  if (!(await rateLimit(`login:${ip}`, 5, 15 * 60_000))) return { error: "محاولات كثيرة. انتظر 15 دقيقة." };

  if (!checkPassword(String(formData.get("password") ?? ""))) return { error: "كلمة المرور غير صحيحة." };
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/* ---------- الإعلانات ---------- */

export type SaveState = { ok?: boolean; error?: string; fieldErrors?: Partial<Record<keyof AnnouncementInput, string>> };

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin");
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
}
