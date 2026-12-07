import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LANG_COOKIE } from "@/i18n/config";

/**
 * 1) لوحة القادة: تجديد جلسة القائد.
 * 2) الموقع العام: الروابط العربية تبقى نظيفة (/join) وتُخدم من /ar داخليًا،
 *    والفرنسية تحت /fr. من اختار الفرنسية يُوجَّه إليها تلقائيًا في زياراته التالية.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return refreshAdminSession(request);

  const first = pathname.split("/")[1];

  // /fr/... صفحة فرنسية حقيقية
  if (first === "fr") return NextResponse.next();

  // /ar/... ليست رابطًا عامًا: نعيد إلى الرابط النظيف
  if (first === "ar") {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  // زائر اختار الفرنسية من قبل: نفتح له النسخة الفرنسية من الصفحة نفسها
  const isPageVisit = request.method === "GET" && !request.headers.has("rsc") && !request.headers.has("next-action");
  if (isPageVisit && request.cookies.get(LANG_COOKIE)?.value === "fr") {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/fr" : `/fr${pathname}`;
    return NextResponse.redirect(url, 307);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/ar${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.SUPABASE_URL;
  // نفس ترتيب authKey() في lib/supabase-auth.ts: المفتاح العام إن وُجد، وإلا السري (يبقى على الخادم)
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // كل الصفحات، ما عدا ملفات Next الداخلية والواجهات البرمجية والملفات الثابتة (فيها نقطة: sw.js، الصور…)
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
