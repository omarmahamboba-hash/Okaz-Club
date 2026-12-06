import type { Metadata } from "next";
import { themeBoot } from "@/components/theme";
import { Mark } from "@/components/brand";
import { cairo } from "./root";
import "./globals.css";

export const metadata: Metadata = { title: "404 — نادي عكاظ الثقافي" };

/** صفحة 404 لأي رابط لا يطابق شيئًا: باللغتين، لأننا لا نعرف لغة الزائر هنا */
export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="grid min-h-dvh place-items-center bg-parchment px-6 text-center">
        <main className="max-w-md">
          <Mark className="mx-auto h-24 w-auto opacity-80" />
          <h1 className="mt-8 font-display text-3xl font-bold text-ink">هذه الصفحة لم تُكتب بعد</h1>
          <p className="mt-3 text-ink/60">ربما نُقلت، أو أنها قيد الإعداد.</p>
          <p lang="fr" dir="ltr" className="mt-6 text-sm text-ink/50">
            Cette page n’existe pas, ou elle a été déplacée.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="/" className="rounded-full bg-brand px-6 py-3 font-semibold text-cream hover:bg-brand-deep">
              العودة إلى الرئيسية
            </a>
            <a href="/fr" lang="fr" className="rounded-full px-6 py-3 font-semibold text-brand ring-1 ring-brand/25 hover:bg-sand">
              Accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
