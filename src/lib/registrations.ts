import "server-only";
import { readLocal, StorageUnavailableError, supabase, updateLocal } from "./db";
import type { Member, MembershipInput } from "./membership";

export { StorageUnavailableError };
export class DuplicatePhoneError extends Error {}

export type MemberStatus = "pending" | "card_delivered";
export type MemberRecord = Member & { status: MemberStatus };

/** الرقم التسلسلي للبطاقة: 0001، 0002… */
export const formatSerial = (n: number) => String(n).padStart(4, "0");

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
});

export async function saveRegistration(input: MembershipInput): Promise<Member> {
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
      })
      .select("member_id, created_at")
      .single();
    if (error?.code === "23505") throw new DuplicatePhoneError();
    if (error || !data) {
      console.error("[members] insert failed", error?.code, error?.message);
      throw new StorageUnavailableError();
    }
    return { ...input, id: data.member_id, createdAt: data.created_at };
  }

  return updateLocal<MemberRecord, MemberRecord>("members", (items) => {
    if (items.some((m) => m.phone === input.phone)) throw new DuplicatePhoneError();
    const next = Math.max(0, ...items.map((m) => Number(m.id) || 0)) + 1;
    const member: MemberRecord = { ...input, id: formatSerial(next), createdAt: new Date().toISOString(), status: "pending" };
    return { items: [member, ...items], result: member };
  });
}

export async function listMembers(): Promise<MemberRecord[]> {
  if (supabase) {
    const { data, error } = await supabase.from("members").select("*").order("created_at", { ascending: false }).limit(5000);
    if (error) throw new StorageUnavailableError(error.message);
    return (data as Row[]).map(fromRow);
  }
  return readLocal<MemberRecord>("members");
}

export async function setMemberStatus(id: string, status: MemberStatus) {
  if (supabase) {
    const { error } = await supabase.from("members").update({ status }).eq("member_id", id);
    if (error) throw new StorageUnavailableError(error.message);
    return;
  }
  await updateLocal<MemberRecord, void>("members", (items) => ({
    items: items.map((m) => (m.id === id ? { ...m, status } : m)),
    result: undefined,
  }));
}
