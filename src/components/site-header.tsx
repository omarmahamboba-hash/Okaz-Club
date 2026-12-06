"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { stripLocale } from "@/i18n/config";
import { LangRow, LangSwitch } from "./lang-switch";
import { ThemeRow, ThemeToggle } from "./theme";
import { BrandLink } from "./brand";
import { InstallButton } from "./pwa";

export function SiteHeader() {
  const { t, href } = useI18n();
  const pathname = stripLocale(usePathname());
  const navigation = [
    { href: "/", label: t.nav.home },
    { href: "/#announcements", label: t.nav.announcements },
    { href: "/leaders", label: t.nav.leaders },
  ];
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-[background,box-shadow,border-color] duration-300 ${
        scrolled || open
          ? "border-b border-brand/10 bg-paper/85 shadow-[0_6px_30px_-18px_rgb(71_35_25/0.45)] backdrop-blur-xl"
          : "border-b border-transparent bg-paper/0"
      }`}
    >
      <div className="container-site flex h-[4.5rem] items-center justify-between gap-6">
        <BrandLink t={t} home={href("/")} />

        <nav aria-label={t.header.mainNav} className="hidden items-center gap-1 md:flex">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={href(item.href)}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isActive(item.href) ? "bg-sand text-brand" : "text-ink/75 hover:bg-parchment hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1 md:flex">
            <LangSwitch className="grid size-10 place-items-center rounded-full text-ink/75 transition hover:bg-parchment hover:text-ink" />
            <ThemeToggle labels={t.header} className="grid size-10 place-items-center rounded-full text-ink/75 transition hover:bg-parchment hover:text-ink" />
          </div>
          {/* زر التثبيت: ظاهر دائمًا في الرأس حين يكون التثبيت ممكنًا */}
          <InstallButton
            placement="bottom"
            label={<span className="hidden min-[420px]:inline">{t.header.app}</span>}
            className="install-pill inline-flex size-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold text-brand-deep transition active:scale-[0.97] min-[420px]:size-auto min-[420px]:px-3.5 min-[420px]:py-2"
          />
          <Link
            href={href("/join")}
            className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-cream shadow-[0_8px_20px_-10px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.97] sm:inline-flex"
          >
            {t.header.joinNow}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.header.closeMenu : t.header.openMenu}
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-parchment md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label={t.header.mobileNav} className="container-site h-[calc(100dvh-4.5rem-env(safe-area-inset-top))] animate-rise pt-2 pb-8 md:hidden">
          <ul className="space-y-1">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={href(item.href)}
                  onClick={() => setOpen(false)}
                  className={`block rounded-2xl px-5 py-4 font-display text-xl font-bold ${
                    isActive(item.href) ? "bg-sand text-brand" : "text-ink active:bg-parchment"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 divide-y divide-brand/10 rounded-2xl bg-parchment/70 px-5 ring-1 ring-brand/10">
            <ThemeRow label={t.header.nightMode} className="py-3.5 font-semibold text-ink" />
            <LangRow className="py-3.5 font-semibold text-ink" />
          </div>
          <Link href={href("/join")} className="mt-6 block rounded-full bg-brand px-5 py-4 text-center font-display text-lg font-bold text-cream">
            {t.header.joinNow}
          </Link>
          <div className="mt-3 flex justify-center">
            <InstallButton
              placement="top"
              label={t.header.installClub}
              className="flex items-center gap-2 rounded-full px-5 py-3 font-display font-bold text-brand ring-1 ring-brand/20 active:bg-parchment"
            />
          </div>
        </nav>
      )}
    </header>
  );
}
