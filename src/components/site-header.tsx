"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { navigation } from "@/content/site";
import { BrandLink } from "./brand";

export function SiteHeader() {
  const pathname = usePathname();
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
        <BrandLink />

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 md:flex">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isActive(item.href) ? "bg-sand text-brand" : "text-ink/75 hover:bg-parchment hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/join"
            className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-paper shadow-[0_8px_20px_-10px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.97] sm:inline-flex"
          >
            انتسب الآن
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-parchment md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="التنقل" className="container-site h-[calc(100dvh-4.5rem-env(safe-area-inset-top))] animate-rise pt-2 pb-8 md:hidden">
          <ul className="space-y-1">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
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
          <Link href="/join" className="mt-6 block rounded-full bg-brand px-5 py-4 text-center font-display text-lg font-bold text-paper">
            انتسب الآن
          </Link>
        </nav>
      )}
    </header>
  );
}
