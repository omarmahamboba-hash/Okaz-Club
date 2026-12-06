/** تنبيه واضح في سجلات الخادم عند نقص إعدادات الإنتاج */
export function register() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_RUNTIME !== "nodejs") return;

  const missing = ["NEXT_PUBLIC_SITE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY"].filter(
    (k) => !process.env[k],
  );
  if (missing.length) console.warn(`[okaz] Missing environment variables: ${missing.join(", ")} — see DEPLOY.md`);
}
