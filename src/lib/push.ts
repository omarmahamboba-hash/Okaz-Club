import "server-only";
import webpush, { type PushSubscription } from "web-push";
import { z } from "zod";
import { supabase } from "./db";

/**
 * إشعارات الهاتف (Web Push): تصل حتى والموقع مغلق.
 * - المنتسب: عند قبول دفعه أو رفضه.
 * - القادة: عند وصول إثبات دفع جديد.
 * على آيفون تعمل فقط إذا ثُبّت الموقع كتطبيق (iOS 16.4+).
 */

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || "https://okaz.example";

export const pushConfigured = () => Boolean(publicKey && privateKey && supabase);
if (publicKey && privateKey) webpush.setVapidDetails(site, publicKey, privateKey);

export const subscriptionSchema = z.object({
  endpoint: z.url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
});
export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

export type PushPayload = { title: string; body: string; url: string; tag?: string };

export async function saveSubscription(sub: SubscriptionInput, owner: { memberId: string } | { adminEmail: string }) {
  if (!supabase) return;
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      member_id: "memberId" in owner ? owner.memberId : null,
      admin_email: "adminEmail" in owner ? owner.adminEmail : null,
    },
    { onConflict: "endpoint" },
  );
  if (error) console.error("[push] save failed", error.message);
}

export async function removeSubscription(endpoint: string) {
  if (!supabase) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

/** عند إزالة قائد: تُحذف أجهزته من قائمة إشعارات القادة */
export async function removeAdminSubscriptions(email: string) {
  if (!supabase) return;
  await supabase.from("push_subscriptions").delete().eq("admin_email", email.toLowerCase());
}

type SubRow = { endpoint: string; p256dh: string; auth: string };

async function sendAll(rows: SubRow[], payload: PushPayload) {
  if (!pushConfigured() || rows.length === 0) return;
  const body = JSON.stringify(payload);
  await Promise.all(
    rows.map(async (r) => {
      const sub: PushSubscription = { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } };
      try {
        await webpush.sendNotification(sub, body, { TTL: 60 * 60 * 24 * 3, urgency: "high" });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // الاشتراك انتهى (أُلغي الإذن أو حُذف التطبيق): نحذفه
        if (code === 404 || code === 410) await removeSubscription(r.endpoint);
        else console.error("[push] send failed", code);
      }
    }),
  );
}

export async function notifyMember(memberId: string, payload: PushPayload) {
  if (!supabase) return;
  const { data } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth").eq("member_id", memberId);
  await sendAll((data as SubRow[]) ?? [], payload);
}

/** إلى أجهزة القادة الحاليين فقط (من بقي في جدول admins) */
export async function notifyAdmins(payload: PushPayload) {
  if (!supabase) return;
  const { data: admins } = await supabase.from("admins").select("email");
  const emails = ((admins as { email: string }[]) ?? []).map((a) => a.email);
  if (emails.length === 0) return;
  const { data } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth").in("admin_email", emails);
  await sendAll((data as SubRow[]) ?? [], payload);
}
