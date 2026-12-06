import type { Metadata, Viewport } from "next";
import { Amiri, Cairo } from "next/font/google";
import { club } from "@/content/site";
import { RegisterSW } from "@/components/pwa";
import "./globals.css";

// Cairo: خط مستدير واضح حتى في الأحجام الصغيرة، للنصوص والعناوين معًا
const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-cairo", display: "swap" });
const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" });

/** العنوان الكامل للموقع: ضروري لظهور الصورة عند مشاركة الروابط */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: club.name,
  appleWebApp: { capable: true, title: "نادي عكاظ", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  title: { default: `${club.name} — ${club.faculty}`, template: `%s | ${club.name}` },
  description: club.description,
  openGraph: {
    type: "website",
    locale: "ar_MR",
    siteName: club.name,
    title: club.name,
    description: club.description,
  },
  twitter: { card: "summary_large_image", title: club.name, description: club.description },
};

// viewportFit=cover: نتولّى نحن مسافة شريط الحالة (safe-area) فلا يُقص الرأس في التطبيق المثبّت
export const viewport: Viewport = { themeColor: "#883a09", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth" className={`${cairo.variable} ${amiri.variable}`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
