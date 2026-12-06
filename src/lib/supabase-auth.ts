import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * عميل Supabase Auth على الخادم (جلسة القائد في كعكات httpOnly).
 * المفتاح المستخدم هو المفتاح العام (publishable)، ولا يُرسل إلى المتصفح أصلًا.
 */
const AUTH_VARS = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY"] as const;

/** أسماء المتغيرات الناقصة على الخادم (الأسماء فقط، لا القيم) */
export const missingAuthVars = () => AUTH_VARS.filter((k) => !process.env[k]);
export const authConfigured = () => missingAuthVars().length === 0;

export async function authClient() {
  const store = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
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
