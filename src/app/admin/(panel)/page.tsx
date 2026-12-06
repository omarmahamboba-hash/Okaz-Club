import { listAnnouncements } from "@/lib/announcements-store";
import { AnnouncementsManager } from "./announcements-manager";

export default async function AdminAnnouncementsPage() {
  const items = await listAnnouncements().catch(() => null);
  if (!items) return <p className="rounded-2xl bg-paper p-6 text-sienna">تعذّر الاتصال بقاعدة البيانات.</p>;
  return <AnnouncementsManager items={items} />;
}
