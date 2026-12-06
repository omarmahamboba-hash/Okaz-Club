import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { dirOf, getDict, isLocale, locales } from "@/i18n";
import { I18nProvider } from "@/i18n/provider";
import { RegisterSW } from "@/components/pwa";
import { themeBoot } from "@/components/theme";
import { cairo, rootMetadata, rootViewport } from "../root";
import "../globals.css";

/** الصفحات العامة تُبنى مسبقًا باللغتين */
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
export const dynamicParams = false;

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return rootMetadata(getDict(lang), lang);
}

export const viewport: Viewport = rootViewport;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={lang} dir={dirOf(lang)} data-scroll-behavior="smooth" className={cairo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider lang={lang} dict={getDict(lang)}>
          {children}
        </I18nProvider>
        <RegisterSW />
      </body>
    </html>
  );
}
