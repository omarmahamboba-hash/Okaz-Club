import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { InstallBanner } from "@/components/pwa";
import { QuillIntro } from "@/components/quill-intro";
import { getDict, isLocale } from "@/i18n";

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang = isLocale(raw) ? raw : "ar";
  const t = getDict(lang);

  return (
    <>
      {/* أول ما في الصفحة، ليقرّر قبل أي رسم. وفي التخطيط لا يتكرر عند التنقل داخل الموقع */}
      <QuillIntro t={t} lang={lang} />
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-night px-4 py-2 text-cream focus:not-sr-only focus:fixed focus:top-3 focus:start-3"
      >
        {t.header.skip}
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter lang={lang} />
      <InstallBanner />
    </>
  );
}
