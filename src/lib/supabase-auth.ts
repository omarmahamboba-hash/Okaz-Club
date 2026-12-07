import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * عميل Supabase Auth على الخادم (جلسة القائد في كعكات httpOnly).
 * يفضَّل المفتاح العام (publishable)، وإن لم يُضبط في الاستضافة نستعمل المفتاح السري الموجود أصلًا:
 * كلاهما يبقى على الخادم ولا يُرسل إلى المتصفح، وهذا العميل لا يستدعي إلا خدمة الدخول.
 */
export function authKey() {
  return (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/** أسماء المتغيرات الناقصة على الخادم (الأسماء فقط، لا القيم) */
export const missingAuthVars = () => (["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"] as const).filter((k) => !process.env[k]);
export const authConfigured = () => missingAuthVars().length === 0 && Boolean(authKey());

export async function authClient() {
  const store = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, authKey()!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // مكوّن خادم للقراءة فقط: يتولى proxy.ts تحديث الجلسة
        }
      },
    },
  });
}
