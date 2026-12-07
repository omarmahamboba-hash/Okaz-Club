import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readLocal, StorageUnavailableError, supabase, updateLocal } from "./db";
import { requireAdmin } from "./auth";
import type { Member, MembershipInput } from "./membership";

export { StorageUnavailableError };
export class DuplicatePhoneError extends Error {}
export class AccessDeniedError extends Error {}

/**
 * مراحل المنتسب:
 *  pending        سجّل ولم يرفع إثبات الدفع (أو رُفض إثباته: review_note يشرح السبب)
 *  review         رفع الإثبات، بانتظار مراجعة قائد
 *  approved       قُبل الدفع: جاهز لاستلام البطاقة
 *  card_delivered استلم البطاقة الورقية
 */
export const MEMBER_STATUSES = ["pending", "review", "approved", "card_delivered"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export type MemberRecord = Member & {
  status: MemberStatus;
  hasProof: boolean;
  proofUploadedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
};

/** ما يراه المنتسب عن نفسه */
export type MemberProgress = { status: MemberStatus; reviewNote: string | null; proofUploadedAt: string | null };

/** الرقم التسلسلي للبطاقة: 0001، 0002… */
export const formatSerial = (n: number) => String(n).padStart(4, "0");

const PROOFS = "payment-proofs";

type Row = {
  member_id: string;
  full_name: string;
  department: string;
  level: string;
  phone: string;
  committee: string;
  skills: string | null;
  status: MemberStatus;
  created_at: string;
  proof_path?: string | null;
  proof_uploaded_at?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_note?: string | null;
};

const fromRow = (r: Row): MemberRecord => ({
  id: r.member_id,
  fullName: r.full_name,
  department: r.department as Member["department"],
  level: r.level as Member["level"],
  phone: r.phone,
  committee: r.committee,
  skills: r.skills ?? "",
  status: r.status,
  createdAt: r.created_at,
  hasProof: Boolean(r.proof_path),
  proofUploadedAt: r.proof_uploaded_at ?? null,
  reviewedBy: r.reviewed_by ?? null,
  reviewedAt: r.reviewed_at ?? null,
  reviewNote: r.review_note ?? null,
});

/* ---------- مفتاح المنتسب ----------
 * عند التسجيل يُولَّد مفتاح سري يُحفظ في هاتف المنتسب فقط، ونخزّن بصمته (sha256).
 * به وحده يرفع إثباته ويتابع حالته، فلا يستطيع أحد التلاعب بطلب غيره. */
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

function requireDb() {
  if (!supabase) throw new StorageUnavailableError("Supabase is not configured");
  return supabase;
}

async function authorizedRow(id: string, token: string) {
  const db = requireDb();
  if (!/^\d{4,}$/.test(id) || token.length < 20 || token.length > 100) throw new AccessDeniedError();
  const { data, error } = await db.from("members").select("*, access_hash").eq("member_id", id).maybeSingle();
  if (error) throw new StorageUnavailableError(error.message);
  const row = data as (Row & { access_hash: string | null }) | null;
  if (!row?.access_hash || !sameHash(row.access_hash, hash(token))) throw new AccessDeniedError();
  return row;
}

/* ---------- التسجيل ---------- */

export async function saveRegistration(input: MembershipInput): Promise<Member & { token: string }> {
  const token = randomBytes(24).toString("base64url");

  if (supabase) {
    // فحص مسبق حتى لا يُستهلك رقم تسلسلي في محاولة مكررة
    const { data: existing } = await supabase.from("members").select("id").eq("phone", input.phone).maybeSingle();
    if (existing) throw new DuplicatePhoneError();

    const { data, error } = await supabase
      .from("members")
      .insert({
        full_name: input.fullName,
        department: input.department,
        level: input.level,
        phone: input.phone,
        committee: input.committee,
        skills: input.skills || null,
        access_hash: hash(token),
      })
      .select("member_id, created_at")
      .single();
    if (error?.code === "23505") throw new DuplicatePhoneError();
    if (error || !data) {
      console.error("[members] insert failed", error?.code, error?.message);
      throw new StorageUnavailableError();
    }
    return { ...input, id: data.member_id, createdAt: data.created_at, token };
  }

  return updateLocal<MemberRecord, Member & { token: string }>("members", (items) => {
    if (items.some((m) => m.phone === input.phone)) throw new DuplicatePhoneError();
    const next = Math.max(0, ...items.map((m) => Number(m.id) || 0)) + 1;
    const member: MemberRecord = {
      ...input,
      id: formatSerial(next),
      createdAt: new Date().toISOString(),
      status: "pending",
      hasProof: false,
      proofUploadedAt: null,
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
    };
    return { items: [member, ...items], result: { ...member, token } };
  });
}

/* ---------- جانب المنتسب ---------- */

/** صاحب الرقم (لاسترجاع البطاقة بعد التحقق من الاسم في الإجراء) */
export async function findByPhone(phone: string): Promise<MemberRecord | null> {
  if (!supabase) return (await readLocal<MemberRecord>("members")).find((m) => m.phone === phone) ?? null;
  const { data, error } = await supabase.from("members").select("*").eq("phone", phone).maybeSingle();
  if (error) throw new StorageUnavailableError(error.message);
  return data ? fromRow(data as Row) : null;
}

/** للتحقق العام من بطاقة: الاسم والحالة فقط، دون الهاتف أو المهارات */
export async function cardHolder(id: string): Promise<{ id: string; fullName: string; committee: string; status: MemberStatus } | null> {
  if (!/^\d{4,}$/.test(id)) return null;
  if (!supabase) {
    const m = (await readLocal<MemberRecord>("members")).find((x) => x.id === id);
    return m ? { id: m.id, fullName: m.fullName, committee: m.committee, status: m.status } : null;
  }
  const { data, error } = await supabase.from("members").select("member_id, full_name, committee, status").eq("member_id", id).maybeSingle();
  if (error) throw new StorageUnavailableError(error.message);
  return data ? { id: data.member_id, fullName: data.full_name, committee: data.committee, status: data.status as MemberStatus } : null;
}

export async function getProgress(id: string, token: string): Promise<MemberProgress> {
  const r = await authorizedRow(id, token);
  return { status: r.status, reviewNote: r.review_note ?? null, proofUploadedAt: r.proof_uploaded_at ?? null };
}

/** يرفع صورة الإثبات (أو يستبدلها ما دامت لم تُقبل بعد) ويضع الطلب في قائمة المراجعة */
export async function attachProof(id: string, token: string, file: File): Promise<{ member: MemberRecord }> {
  const r = await authorizedRow(id, token);
  if (r.status === "approved" || r.status === "card_delivered") return { member: fromRow(r) };
  const db = requireDb();

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${id}/${Date.now()}.${ext}`;
  const { error: upErr } = await db.storage.from(PROOFS).upload(path, file, { contentType: file.type, upsert: false });
  if (upErr) {
    console.error("[proof] upload failed", upErr.message);
    throw new StorageUnavailableError(upErr.message);
  }

  const now = new Date().toISOString();
  const { data, error } = await db
    .from("members")
    .update({ status: "review", proof_path: path, proof_uploaded_at: now, review_note: null, reviewed_by: null, reviewed_at: null })
    .eq("member_id", id)
    .select("*")
    .single();
  if (error) {
    await db.storage.from(PROOFS).remove([path]);
    throw new StorageUnavailableError(error.message);
  }
  if (r.proof_path) await db.storage.from(PROOFS).remove([r.proof_path]); // الصورة السابقة لم تعد لازمة
  return { member: fromRow(data as Row) };
}

/* ---------- جانب القادة ---------- */

/** بيانات كل المنتسبين: للقادة فقط، فالتحقق هنا مهما كان المستدعي */
export async function listMembers(): Promise<MemberRecord[]> {
  await requireAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("members")
      .select("member_id, full_name, department, level, phone, committee, skills, status, created_at, proof_path, proof_uploaded_at, reviewed_by, reviewed_at, review_note")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw new StorageUnavailableError(error.message);
    return (data as Row[]).map(fromRow);
  }
  return readLocal<MemberRecord>("members");
}

export async function getMember(id: string): Promise<MemberRecord | null> {
  const db = requireDb();
  const { data, error } = await db.from("members").select("*").eq("member_id", id).maybeSingle();
  if (error) throw new StorageUnavailableError(error.message);
  return data ? fromRow(data as Row) : null;
}

/** صورة الإثبات (للقادة فقط: يُستدعى من مسار محمي) */
export async function downloadProof(id: string): Promise<Blob | null> {
  const db = requireDb();
  const { data: row } = await db.from("members").select("proof_path").eq("member_id", id).maybeSingle();
  if (!row?.proof_path) return null;
  const { data, error } = await db.storage.from(PROOFS).download(row.proof_path);
  if (error) {
    console.error("[proof] download failed", error.message);
    return null;
  }
  return data;
}

/** قرار القائد في إثبات الدفع */
export async function reviewPayment(id: string, decision: "approve" | "reject", by: string, note?: string) {
  const db = requireDb();
  const now = new Date().toISOString();
  const patch =
    decision === "approve"
      ? { status: "approved", reviewed_by: by, reviewed_at: now, review_note: null }
      : { status: "pending", reviewed_by: by, reviewed_at: now, review_note: note?.slice(0, 120) || "تعذّر تأكيد الدفع من الصورة." };
  const { data, error } = await db.from("members").update(patch).eq("member_id", id).select("*").maybeSingle();
  if (error) throw new StorageUnavailableError(error.message);
  return data ? fromRow(data as Row) : null;
}

/** تسليم البطاقة (أو التراجع عنه). التسليم يعني أن الدفع تمّ أيضًا. */
export async function setDelivered(id: string, delivered: boolean, by: string) {
  if (!supabase) {
    await updateLocal<MemberRecord, void>("members", (items) => ({
      items: items.map((m) => (m.id === id ? { ...m, status: delivered ? "card_delivered" : "approved" } : m)),
      result: undefined,
    }));
    return;
  }
  const now = new Date().toISOString();
  const { data: cur } = await supabase.from("members").select("status, reviewed_by").eq("member_id", id).maybeSingle();
  const patch = delivered
    ? { status: "card_delivered", delivered_at: now, ...(cur && !cur.reviewed_by ? { reviewed_by: by, reviewed_at: now } : {}) }
    : { status: "approved", delivered_at: null };
  const { error } = await supabase.from("members").update(patch).eq("member_id", id);
  if (error) throw new StorageUnavailableError(error.message);
}

/** عدد الإثباتات بانتظار المراجعة (شارة التبويب) */
export async function countAwaitingReview(): Promise<number> {
  if (!supabase) return 0;
  const { count } = await supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "review");
  return count ?? 0;
}

/** عدد المنتسبين هذا الموسم (عدّاد الصفحة الرئيسية). لا يُفشل الصفحة إن تعذّر */
export async function countMembers(): Promise<number | null> {
  try {
    if (!supabase) return (await readLocal<MemberRecord>("members")).length;
    const { count, error } = await supabase.from("members").select("id", { count: "exact", head: true });
    return error ? null : (count ?? 0);
  } catch {
    return null;
  }
}
