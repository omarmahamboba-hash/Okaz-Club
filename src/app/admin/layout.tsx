import type { Metadata, Viewport } from "next";
import { ar } from "@/i18n/dictionaries/ar";
import { RegisterSW } from "@/components/pwa";
import { themeBoot } from "@/components/theme";
import { cairo, rootMetadata, rootViewport } from "../root";
import "../globals.css";

/** جذر لوحة القادة: عربية دائمًا، ولا تُفهرس */
export const metadata: Metadata = {
  ...rootMetadata(ar, "ar"),
  title: "لوحة القادة",
  alternates: undefined,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = rootViewport;

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-parchment/60">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
