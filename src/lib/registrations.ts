import "server-only";
import { randomInt } from "node:crypto";
import { readLocal, StorageUnavailableError, supabase, updateLocal } from "./db";
import type { Member, MembershipInput } from "./membership";

export { StorageUnavailableError };
export class DuplicatePhoneError extends Error {}

export type MemberStatus = "pending" | "card_delivered";
export type MemberRecord = Member & { status: MemberStatus };

// حروف بلا التباس (لا 0/O ولا 1/I)
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function newMemberId() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `OKZ-${s}`;
}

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
  const member: MemberRecord = { ...input, id: newMemberId(), createdAt: new Date().toISOString(), status: "pending" };

  if (supabase) {
    const { error } = await supabase.from("members").insert({
      member_id: member.id,
      full_name: member.fullName,
      department: member.department,
      level: member.level,
      phone: member.phone,
      committee: member.committee,
      skills: member.skills || null,
    });
    if (error?.code === "23505") throw new DuplicatePhoneError();
    if (error) {
      console.error("[members] insert failed", error.code, error.message);
      throw new StorageUnavailableError();
    }
    return member;
  }

  return updateLocal<MemberRecord, MemberRecord>("members", (items) => {
    if (items.some((m) => m.phone === member.phone)) throw new DuplicatePhoneError();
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
