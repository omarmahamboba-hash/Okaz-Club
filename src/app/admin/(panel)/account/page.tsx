import { requireAdmin } from "@/lib/auth";
import { InstallButton } from "@/components/pwa";
import { PushSetup } from "@/components/push-setup";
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
      <PushSetup audience="admin" />
      <PasswordForm />
      <InstallButton className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand/20 bg-paper px-5 py-3 text-sm font-semibold text-brand transition hover:bg-sand active:scale-[0.98]" />
    </div>
  );
}
