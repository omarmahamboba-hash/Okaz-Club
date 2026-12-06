import "server-only";
import { randomUUID } from "node:crypto";
import { readLocal, StorageUnavailableError, supabase, updateLocal } from "./db";
import { isVisible, sortForDisplay, type Announcement, type AnnouncementInput } from "./announcements";

type Row = {
  id: string;
  kind: Announcement["kind"];
  title: string;
  body: string;
  starts_at: string | null;
  location: string | null;
  link_url: string | null;
  link_label: string | null;
  pinned: boolean;
  published: boolean;
  created_at: string;
};

const fromRow = (r: Row): Announcement => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  body: r.body,
  startsAt: r.starts_at,
  location: r.location,
  linkUrl: r.link_url,
  linkLabel: r.link_label,
  pinned: r.pinned,
  published: r.published,
  createdAt: r.created_at,
});

const toRow = (a: AnnouncementInput) => ({
  kind: a.kind,
  title: a.title,
  body: a.body,
  starts_at: a.startsAt,
  location: a.location,
  link_url: a.linkUrl,
  link_label: a.linkLabel,
  pinned: a.pinned,
  published: a.published,
});

/** إعلان افتتاحي يظهر في بيئة التطوير قبل أن يضيف القادة إعلاناتهم */
const SEED: Announcement[] = [
  {
    id: "seed-campaign",
    kind: "campaign",
    title: "الحملة الكبرى للانتساب مفتوحة",
    body: "سجّل في دقيقة واحصل على بطاقتك الرقمية فورًا.",
    startsAt: null,
    location: "كلية الآداب والعلوم الإنسانية",
    linkUrl: "/join",
    linkLabel: "انتسب الآن",
    pinned: true,
    published: true,
    createdAt: new Date(0).toISOString(),
  },
];

async function localAll() {
  // بلا Supabase في الإنتاج: يظهر الإعلان الافتتاحي فقط (قراءة فقط)
  if (process.env.NODE_ENV === "production") return SEED;
  const items = await readLocal<Announcement>("announcements");
  return items.length ? items : SEED;
}

export async function listAnnouncements(): Promise<Announcement[]> {
  if (supabase) {
    const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
    if (error) throw new StorageUnavailableError(error.message);
    return (data as Row[]).map(fromRow);
  }
  return localAll();
}

/** للواجهة العامة — لا تُسقط الصفحة إذا تعطّل المصدر */
export async function listPublicAnnouncements(): Promise<Announcement[]> {
  try {
    return sortForDisplay((await listAnnouncements()).filter((a) => isVisible(a)));
  } catch (e) {
    console.error("[announcements] unavailable", e);
    return [];
  }
}

export async function getAnnouncement(id: string): Promise<Announcement | null> {
  if (supabase) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data } = await supabase.from("announcements").select("*").eq("id", id).maybeSingle();
    return data ? fromRow(data as Row) : null;
  }
  return (await localAll()).find((a) => a.id === id) ?? null;
}

export async function createAnnouncement(input: AnnouncementInput) {
  if (supabase) {
    const { error } = await supabase.from("announcements").insert(toRow(input));
    if (error) throw new StorageUnavailableError(error.message);
    return;
  }
  const base = await localAll();
  await updateLocal<Announcement, void>("announcements", (items) => ({
    items: [{ ...input, id: randomUUID(), createdAt: new Date().toISOString() }, ...(items.length ? items : base)],
    result: undefined,
  }));
}

export async function updateAnnouncement(id: string, patch: Partial<AnnouncementInput>) {
  if (supabase) {
    const row = Object.fromEntries(Object.entries(toRow(patch as AnnouncementInput)).filter(([, v]) => v !== undefined));
    const { error } = await supabase.from("announcements").update(row).eq("id", id);
    if (error) throw new StorageUnavailableError(error.message);
    return;
  }
  const base = await localAll();
  await updateLocal<Announcement, void>("announcements", (items) => ({
    items: (items.length ? items : base).map((a) => (a.id === id ? { ...a, ...patch } : a)),
    result: undefined,
  }));
}

export async function deleteAnnouncement(id: string) {
  if (supabase) {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) throw new StorageUnavailableError(error.message);
    return;
  }
  const base = await localAll();
  await updateLocal<Announcement, void>("announcements", (items) => ({
    items: (items.length ? items : base).filter((a) => a.id !== id),
    result: undefined,
  }));
}
