import type { Metadata, Viewport } from "next";
import { Amiri, IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic } from "next/font/google";
import { club } from "@/content/site";
import "./globals.css";

// Noto Kufi Arabic هو خط اسم النادي في الشعار نفسه (الوزن 900)
const kufi = Noto_Kufi_Arabic({ subsets: ["arabic"], weight: ["500", "700", "900"], variable: "--font-kufi", display: "swap" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });
const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${club.name} — ${club.faculty}`, template: `%s | ${club.name}` },
  description: club.description,
  openGraph: {
    type: "website",
    locale: "ar_MR",
    siteName: club.name,
    title: club.name,
    description: club.motto,
  },
};

export const viewport: Viewport = { themeColor: "#883a09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth" className={`${kufi.variable} ${plex.variable} ${amiri.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
