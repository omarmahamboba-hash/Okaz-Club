import { listMembers } from "@/lib/registrations";
import { MembersTable } from "./members-table";

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [members, sp] = await Promise.all([listMembers().catch(() => null), searchParams]);
  if (!members) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;
  return <MembersTable members={members} initialStatus={sp.status} />;
}
