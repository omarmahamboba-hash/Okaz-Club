import type { Metadata } from "next";
import { club } from "@/content/site";

const image = { url: "/opengraph-image.png", width: 1200, height: 630, alt: club.name };

/**
 * معاينة الرابط عند مشاركته (واتساب، فيسبوك، X…): صورة + عنوان + تعريف قصير.
 * تعريف openGraph في صفحة فرعية يستبدل تعريف الجذر كاملًا، لذا نعيد الصورة هنا صراحة.
 */
export function sharePreview({ title, description, path }: { title: string; description: string; path: string }): Pick<Metadata, "openGraph" | "twitter" | "alternates"> {
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "ar_MR", siteName: club.name, url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
