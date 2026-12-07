import { requireAdmin } from "@/lib/auth";
import { listMembers } from "@/lib/registrations";
import { cardCodes } from "@/lib/card-code";
import { MembersTable } from "./members-table";

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  // التحقق هنا لا في التخطيط فقط: التخطيط لا يُعاد تنفيذه عند التنقل داخل اللوحة
  await requireAdmin();
  const [members, sp] = await Promise.all([listMembers().catch(() => null), searchParams]);
  if (!members) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;
  // رمز كل بطاقة: يبحث به القائد ليتأكد أن البطاقة أصلية
  const codes = await cardCodes(members.map((m) => m.id)).catch(() => ({}));
  return <MembersTable members={members} codes={codes} initialStatus={sp.status} />;
}
