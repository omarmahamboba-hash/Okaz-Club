import Link from "next/link";
import { Mark } from "@/components/brand";

export default function NotFound() {
  return (
    <section className="container-site flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <Mark className="h-24 w-auto opacity-80" />
      <h1 className="mt-8 font-display text-3xl font-bold text-ink">هذه الصفحة لم تُكتب بعد</h1>
      <p className="mt-3 text-ink/60">ربما نُقلت، أو أنها قيد الإعداد.</p>
      <Link href="/" className="mt-8 rounded-full bg-brand px-6 py-3 font-semibold text-paper hover:bg-brand-deep">
        العودة إلى الرئيسية
      </Link>
    </section>
  );
}
