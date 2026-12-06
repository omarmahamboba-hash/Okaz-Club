"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Megaphone, ShieldCheck, Users } from "lucide-react";

const tabs = [
  { href: "/admin", label: "الإعلانات", icon: Megaphone },
  { href: "/admin/members", label: "المنتسبون", icon: Users },
];

export function AdminTabs({ president }: { president: boolean }) {
  const pathname = usePathname();
  const items = president ? [...tabs, { href: "/admin/team", label: "الفريق", icon: ShieldCheck }] : tabs;
  return (
    <nav className="flex gap-1 rounded-full bg-parchment p-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            className={`flex items-center gap-1.5 rounded-full px-3 py-2 sm:px-4 text-sm font-semibold transition ${
              active ? "bg-paper text-brand shadow-sm" : "text-ink/60 hover:text-ink"
            }`}
          >
            <Icon className="size-4" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
