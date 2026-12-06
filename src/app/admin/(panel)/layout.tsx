import Link from "next/link";
import { CircleUserRound, ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { countAwaitingReview } from "@/lib/registrations";
import { InstallBanner } from "@/components/pwa";
import { Mark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme";
import { logout } from "../actions";
import { AdminBottomNav, AdminTabs } from "./tabs";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const awaiting = await countAwaitingReview().catch(() => 0);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-brand/10 bg-paper/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="container-site flex h-16 items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-full bg-parchment ring-1 ring-brand/10">
              <Mark className="h-6 w-auto" />
            </span>
            <span className="font-display font-bold text-ink">لوحة القادة</span>
          </Link>
          <AdminTabs president={admin.role === "president"} awaiting={awaiting} />
          <div className="ms-auto flex items-center gap-1">
            <Link
              href="/admin/account"
              title={admin.email}
              aria-label="حسابي"
              className="flex items-center gap-2 rounded-full px-2.5 py-2 text-xs text-ink/60 hover:bg-parchment hover:text-ink"
            >
              <CircleUserRound className="size-4" />
              <span className="hidden max-w-36 truncate lg:block">{admin.name ?? admin.email}</span>
            </Link>
            <ThemeToggle labels={{ toDark: "الوضع الليلي", toLight: "الوضع النهاري" }} className="grid size-10 place-items-center rounded-full text-ink/60 hover:bg-parchment hover:text-ink [&_svg]:size-4" />
            <Link href="/" target="_blank" aria-label="عرض الموقع" title="عرض الموقع" className="grid size-10 place-items-center rounded-full text-ink/60 hover:bg-parchment hover:text-ink">
              <ExternalLink className="size-4" />
            </Link>
            <form action={logout}>
              <button aria-label="خروج" title="خروج" className="grid size-10 place-items-center rounded-full text-ink/60 hover:bg-parchment hover:text-sienna">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container-site flex-1 pt-5 pb-28 sm:pt-8 md:pb-12">{children}</main>
      <AdminBottomNav president={admin.role === "president"} awaiting={awaiting} />
      <InstallBanner aboveNav />
    </>
  );
}
