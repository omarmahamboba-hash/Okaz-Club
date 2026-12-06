import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * عميل Supabase Auth على الخادم (جلسة القائد في كعكات httpOnly).
 * المفتاح المستخدم هو المفتاح العام (publishable)، ولا يُرسل إلى المتصفح أصلًا.
 */
export const authConfigured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);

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
