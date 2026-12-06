"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Megaphone, ShieldCheck, Users, WalletCards } from "lucide-react";

const base = [
  { href: "/admin", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/admin/payments", label: "المدفوعات", icon: WalletCards },
  { href: "/admin/members", label: "المنتسبون", icon: Users },
  { href: "/admin/announcements", label: "الإعلانات", icon: Megaphone },
];

const useItems = (president: boolean) => (president ? [...base, { href: "/admin/team", label: "الفريق", icon: ShieldCheck }] : base);
const isActive = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

function Badge({ n, className = "" }: { n: number; className?: string }) {
  if (!n) return null;
  return <span className={`grid min-w-5 place-items-center rounded-full bg-sienna px-1 text-[10px] leading-5 font-bold text-paper tabular-nums ${className}`}>{n > 99 ? "99+" : n}</span>;
}

/** شريط علوي على الشاشات الواسعة */
export function AdminTabs({ president, awaiting = 0 }: { president: boolean; awaiting?: number }) {
  const pathname = usePathname();
  return (
    <nav className="hidden gap-1 rounded-full bg-parchment p-1 md:flex">
      {useItems(president).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
              active ? "bg-paper text-brand shadow-sm" : "text-ink/60 hover:text-ink"
            }`}
          >
            <Icon className="size-4" />
            {label}
            {href === "/admin/payments" && <Badge n={awaiting} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** شريط سفلي على الهاتف: في متناول الإبهام */
export function AdminBottomNav({ president, awaiting = 0 }: { president: boolean; awaiting?: number }) {
  const pathname = usePathname();
  const items = useItems(president);
  return (
    <nav
      aria-label="أقسام اللوحة"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-brand/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="flex touch-manipulation flex-col items-center gap-1 py-2.5 text-[11px] font-semibold select-none active:opacity-60"
              >
                <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-150 ${active ? "bg-brand text-paper" : "text-ink/50"}`}>
                  <Icon className="size-[18px]" />
                  {href === "/admin/payments" && <Badge n={awaiting} className="absolute -top-1.5 end-0.5 ring-2 ring-paper" />}
                </span>
                <span className={active ? "text-brand" : "text-ink/50"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
