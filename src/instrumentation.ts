/** تنبيه واضح في سجلات الخادم عند نقص إعدادات الإنتاج */
export function register() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_RUNTIME !== "nodejs") return;

  const missing = ["NEXT_PUBLIC_SITE_URL", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_PASSWORD", "SESSION_SECRET"].filter(
    (k) => !process.env[k],
  );
  if (missing.length) console.warn(`[okaz] Missing environment variables: ${missing.join(", ")} — see DEPLOY.md`);
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length < 32) console.warn("[okaz] SESSION_SECRET must be at least 32 characters");
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 12) console.warn("[okaz] ADMIN_PASSWORD should be at least 12 characters");
}
