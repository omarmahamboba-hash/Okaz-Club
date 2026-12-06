import { listMembers } from "@/lib/registrations";
import { MembersTable } from "./members-table";

export default async function AdminMembersPage() {
  const members = await listMembers().catch(() => null);
  if (!members) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;
  return <MembersTable members={members} />;
}
