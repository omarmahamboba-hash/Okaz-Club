import "server-only";
import { supabase } from "./db";

/**
 * حد المحاولات.
 * - مع Supabase: عدّاد ذري في قاعدة البيانات، مشترك بين كل نسخ الخادم (serverless).
 * - بدونه (التطوير): عدّاد في الذاكرة.
 */
const hits = new Map<string, number[]>();

function memoryLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const allowed = recent.length < limit;
  if (allowed) recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  return allowed;
}

export async function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000): Promise<boolean> {
  if (supabase) {
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: Math.round(windowMs / 1000),
    });
    if (!error) return data === true;
    console.error("[rate-limit] rpc failed, using memory", error.message);
  }
  return memoryLimit(key, limit, windowMs);
}

/** عنوان الزائر كما يمرّره مزوّد الاستضافة */
export function clientIp(h: Headers) {
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
