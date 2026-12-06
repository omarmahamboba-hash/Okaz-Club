import { requireAdmin } from "@/lib/auth";
import { listMembers } from "@/lib/registrations";
import { PaymentsQueue } from "./payments-queue";

export default async function PaymentsPage() {
  // التحقق هنا لا في التخطيط فقط: التخطيط لا يُعاد تنفيذه عند التنقل داخل اللوحة
  await requireAdmin();
  const members = await listMembers().catch(() => null);
  if (!members) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;

  // الأقدم أولًا: من انتظر أكثر يُراجع أولًا
  const queue = members.filter((m) => m.status === "review").sort((a, b) => (a.proofUploadedAt ?? "").localeCompare(b.proofUploadedAt ?? ""));
  const recent = members
    .filter((m) => m.reviewedAt)
    .sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""))
    .slice(0, 8);
  const ready = members.filter((m) => m.status === "approved").length;

  return <PaymentsQueue queue={queue} recent={recent} ready={ready} />;
}
