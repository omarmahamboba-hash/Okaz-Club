import { listAdmins, requirePresident } from "@/lib/auth";
import { TeamManager } from "./team-manager";

export default async function TeamPage() {
  const me = await requirePresident();
  const admins = await listAdmins();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">الفريق</h1>
        <p className="mt-1 text-sm text-ink/55">أنشئ حسابًا لكل قائد، وأرسل له بيانات الدخول.</p>
      </div>
      <TeamManager admins={admins} me={me.email} />
    </div>
  );
}
