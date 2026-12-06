import "server-only";
import { readLocal, supabase, updateLocal } from "./db";

/**
 * إعدادات الموقع التي يتحكّم فيها القادة من اللوحة.
 * تُحفظ ملفًا صغيرًا في حاوية خاصة على Supabase (لا تحتاج جدولًا)،
 * وإن تعذّرت قراءتها تُستعمل القيم الافتراضية فلا تتعطل الصفحة.
 */
export type SiteSettings = {
  /** عدّاد «انضم إلى عكاظ N طالبًا» في الصفحة الرئيسية */
  showMemberCounter: boolean;
};

const DEFAULTS: SiteSettings = { showMemberCounter: true };
const BUCKET = "site-config";
const FILE = "settings.json";

export async function getSettings(): Promise<SiteSettings> {
  try {
    if (!supabase) {
      const [local] = await readLocal<SiteSettings>("settings");
      return { ...DEFAULTS, ...local };
    }
    const { data, error } = await supabase.storage.from(BUCKET).download(FILE);
    if (error || !data) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(await data.text()) as Partial<SiteSettings>) };
  } catch {
    return DEFAULTS;
  }
}

export async function updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const next = { ...(await getSettings()), ...patch };
  if (!supabase) {
    await updateLocal<SiteSettings, null>("settings", () => ({ items: [next], result: null }));
    return next;
  }
  const body = new Blob([JSON.stringify(next)], { type: "application/json" });
  const put = () => supabase!.storage.from(BUCKET).upload(FILE, body, { upsert: true, contentType: "application/json", cacheControl: "0" });

  let { error } = await put();
  // أول حفظ: الحاوية لم تُنشأ بعد
  if (error && /bucket.*not.*found|not found/i.test(error.message)) {
    await supabase.storage.createBucket(BUCKET, { public: false });
    ({ error } = await put());
  }
  if (error) throw new Error(error.message);
  return next;
}
