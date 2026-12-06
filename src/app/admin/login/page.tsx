import { redirect } from "next/navigation";
import Link from "next/link";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { Mark } from "@/components/brand";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");

  return (
    <main className="grid flex-1 place-items-center px-5 py-16">
      <div className="w-full max-w-sm animate-rise">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="grid size-20 place-items-center rounded-full bg-paper ring-1 ring-brand/15">
            <Mark className="h-12 w-auto" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-ink">لوحة القادة</h1>
        </div>

        {adminConfigured() ? (
          <LoginForm />
        ) : (
          <p className="rounded-2xl bg-paper p-5 text-center text-sm leading-7 text-ink/70">
            اللوحة غير مفعّلة. اضبط <code dir="ltr">ADMIN_PASSWORD</code> و<code dir="ltr">SESSION_SECRET</code> في إعدادات الخادم.
          </p>
        )}

        <Link href="/" className="mt-8 block text-center text-sm text-ink/50 hover:text-brand">
          العودة إلى الموقع
        </Link>
      </div>
    </main>
  );
}
