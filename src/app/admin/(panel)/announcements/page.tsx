import { requireAdmin } from "@/lib/auth";
import { listAnnouncements } from "@/lib/announcements-store";
import { AnnouncementsManager } from "./announcements-manager";

export default async function AdminAnnouncementsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  // التحقق هنا لا في التخطيط فقط: التخطيط لا يُعاد تنفيذه عند التنقل داخل اللوحة
  await requireAdmin();
  const [items, sp] = await Promise.all([listAnnouncements().catch(() => null), searchParams]);
  if (!items) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;
  return <AnnouncementsManager items={items} startNew={sp.new === "1"} />;
}
