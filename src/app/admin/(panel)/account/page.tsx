import { requireAdmin } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export default async function AccountPage() {
  const me = await requireAdmin();
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">حسابي</h1>
        <p dir="ltr" className="mt-1 text-right text-sm text-ink/55">
          {me.email}
        </p>
      </div>
      <PasswordForm />
    </div>
  );
}
