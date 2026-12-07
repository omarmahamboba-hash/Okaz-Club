import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { supabase } from "./db";

/*
 * رمز التحقق المطبوع على البطاقة.
 *
 * يُحسب من الرقم التسلسلي بسرّ لا يعرفه إلا الخادم (HMAC-SHA256)، فلا يمكن توليد رمز صحيح
 * لبطاقة مزوّرة أو مصنوعة بالذكاء الاصطناعي. صفحة التحقق (رمز QR على البطاقة) تعرض الاسم
 * الحقيقي وحالة العضوية من قاعدة البيانات، فتُكشف أي بطاقة منسوخة بغير اسم صاحبها.
 *
 * السر يُولَّد مرة واحدة ويُحفظ في حاوية خاصة على Supabase: لا يحتاج متغيرًا في الاستضافة،
 * ولا يتغير إذا جُدّدت مفاتيح Supabase. لو حُذف، تصبح رموز كل البطاقات القديمة غير صالحة.
 */

const BUCKET = "site-config";
const FILE = "card-secret.json";
// بلا أحرف ملتبسة (0/O، 1/I/L، U): أسهل للقراءة والإملاء
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

let cached: Promise<Buffer> | null = null;

async function loadSecret(): Promise<Buffer> {
  if (!supabase) {
    // التطوير بلا Supabase: سرّ ثابت محليًا فقط
    if (process.env.NODE_ENV === "production") throw new Error("Supabase is not configured");
    return Buffer.from("okaz-local-development-card-secret");
  }
  const read = async () => {
    const { data } = await supabase!.storage.from(BUCKET).download(FILE);
    if (!data) return null;
    const { secret } = JSON.parse(await data.text()) as { secret?: string };
    return secret && secret.length >= 32 ? Buffer.from(secret, "base64url") : null;
  };

  const existing = await read();
  if (existing) return existing;

  // أول استعمال: نولّد السر. upsert:false يمنع نسختين متزامنتين من الكتابة فوق بعضهما
  const secret = randomBytes(32).toString("base64url");
  const body = new Blob([JSON.stringify({ secret, createdAt: new Date().toISOString() })], { type: "application/json" });
  let { error } = await supabase.storage.from(BUCKET).upload(FILE, body, { upsert: false, contentType: "application/json" });
  if (error && /bucket.*not.*found|not found/i.test(error.message)) {
    await supabase.storage.createBucket(BUCKET, { public: false });
    ({ error } = await supabase.storage.from(BUCKET).upload(FILE, body, { upsert: false, contentType: "application/json" }));
  }
  // سبقتنا نسخة أخرى: نقرأ ما كتبته
  const final = await read();
  if (!final) throw new Error(`card secret unavailable: ${error?.message ?? "unknown"}`);
  return final;
}

function secret() {
  cached ??= loadSecret().catch((e) => {
    cached = null; // نعيد المحاولة في الطلب التالي
    throw e;
  });
  return cached;
}

function encode(bytes: Buffer, length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** رمز البطاقة: 8 أحرف تُعرض «ABCD-2345» */
export async function cardCode(memberId: string) {
  const mac = createHmac("sha256", await secret()).update(`okaz-card:v1:${memberId}`).digest();
  return encode(mac, 8);
}

/** «abcd 2345» أو «ABCD-2345» → «ABCD2345» */
export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** هل الرمز صحيح لهذا الرقم؟ (مقارنة ثابتة الزمن) */
export async function checkCardCode(memberId: string, raw: string) {
  const given = Buffer.from(normalizeCode(raw));
  const expected = Buffer.from(await cardCode(memberId));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** رموز عدة منتسبين دفعة واحدة (للوحة القادة) */
export async function cardCodes(ids: string[]) {
  const key = await secret();
  return Object.fromEntries(ids.map((id) => [id, encode(createHmac("sha256", key).update(`okaz-card:v1:${id}`).digest(), 8)]));
}
