"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { CalendarDays, Eye, EyeOff, IdCard, Loader2, Megaphone, Moon, Pencil, Pin, PinOff, Plus, Trash2, X } from "lucide-react";
import { KINDS, KIND_KEYS, fmtFull, isVisible, sortForDisplay, type Announcement, type Kind } from "@/lib/announcements";
import { AnnouncementCard } from "@/components/announcement-card";
import { removeAnnouncement, saveAnnouncement, togglePinned, togglePublished, type SaveState } from "../../actions";

const KIND_ICON = { campaign: IdCard, evening: Moon, event: CalendarDays, notice: Megaphone };

type Draft = Omit<Announcement, "id" | "createdAt"> & { id?: string };

const EMPTY: Draft = {
  kind: "evening",
  title: "",
  body: "",
  startsAt: null,
  location: "",
  linkUrl: "",
  linkLabel: "",
  pinned: false,
  published: true,
};

/** اقتراحات تملأ الحقول الفارغة عند اختيار النوع */
const KIND_DEFAULTS: Partial<Record<Kind, Partial<Draft>>> = {
  campaign: { linkUrl: "/join", linkLabel: "انتسب الآن", pinned: true },
};

export function AnnouncementsManager({ items, startNew }: { items: Announcement[]; startNew?: boolean }) {
  const [draft, setDraft] = useState<Draft | null>(startNew ? EMPTY : null);
  const sorted = useMemo(() => sortForDisplay(items), [items]);
  const live = sorted.filter((a) => isVisible(a));
  const rest = sorted.filter((a) => !isVisible(a));

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">الإعلانات</h1>
          <p className="mt-1 text-sm text-ink/55">{live.length} ظاهر على الموقع الآن</p>
        </div>
        {!draft && (
          <button
            onClick={() => setDraft(EMPTY)}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 font-semibold text-paper shadow-[0_14px_30px_-16px_var(--color-brand)] transition hover:bg-brand-deep active:scale-[0.98]"
          >
            <Plus className="size-5" /> إعلان جديد
          </button>
        )}
      </div>

      {draft && <Editor key={draft.id ?? "new"} initial={draft} onClose={() => setDraft(null)} />}

      <List title="على الموقع" items={live} onEdit={setDraft} empty="لا إعلانات ظاهرة. أضف أول إعلان." />
      {rest.length > 0 && <List title="مخفية أو منتهية" items={rest} onEdit={setDraft} dim />}
    </div>
  );
}

function List({ title, items, onEdit, empty, dim }: { title: string; items: Announcement[]; onEdit: (d: Draft) => void; empty?: string; dim?: boolean }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold text-ink/50">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-brand/20 p-8 text-center text-sm text-ink/45">{empty}</p>
      ) : (
        <ul className="divide-y divide-brand/8 overflow-hidden rounded-3xl border border-brand/10 bg-paper">
          {items.map((a) => (
            <Row key={a.id} a={a} onEdit={onEdit} dim={dim} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({ a, onEdit, dim }: { a: Announcement; onEdit: (d: Draft) => void; dim?: boolean }) {
  const [pending, start] = useTransition();
  const Icon = KIND_ICON[a.kind];
  const run = (fn: () => Promise<void>) => start(fn);

  return (
    <li className={`flex items-center gap-4 p-4 transition sm:px-5 ${pending ? "opacity-50" : ""} ${dim ? "bg-parchment/40" : ""}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${dim ? "bg-sand/60 text-ink/40" : "bg-sand text-brand"}`}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${dim ? "text-ink/50" : "text-ink"}`}>
          {a.pinned && <Pin className="ml-1 inline size-3.5 text-clay" />}
          {a.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-ink/45">
          {KINDS[a.kind].label}
          {a.startsAt && ` · ${fmtFull(a.startsAt)}`}
          {!a.published && " · مخفي"}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        <IconBtn label={a.published ? "إخفاء" : "نشر"} onClick={() => run(() => togglePublished(a.id))}>
          {a.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </IconBtn>
        <IconBtn label={a.pinned ? "إلغاء التثبيت" : "تثبيت أولًا"} onClick={() => run(() => togglePinned(a.id))} className="hidden sm:grid">
          {a.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
        </IconBtn>
        <IconBtn label="تعديل" onClick={() => onEdit({ ...a, location: a.location ?? "", linkUrl: a.linkUrl ?? "", linkLabel: a.linkLabel ?? "" })}>
          <Pencil className="size-4" />
        </IconBtn>
        <IconBtn
          label="حذف"
          danger
          onClick={() => {
            if (confirm(`حذف «${a.title}» نهائيًا؟`)) run(() => removeAnnouncement(a.id));
          }}
        >
          <Trash2 className="size-4" />
        </IconBtn>
      </div>
    </li>
  );
}

function IconBtn({ label, onClick, children, danger, className = "grid" }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`size-10 place-items-center rounded-full text-ink/55 transition hover:bg-parchment ${danger ? "hover:text-sienna" : "hover:text-ink"} ${className}`}
    >
      {children}
    </button>
  );
}

function Editor({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [state, action, pending] = useActionState<SaveState, FormData>(saveAnnouncement, {});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  const preview: Announcement = {
    ...d,
    id: "preview",
    createdAt: "",
    location: d.location || null,
    linkUrl: d.linkUrl || null,
    linkLabel: d.linkLabel || null,
  };
  const fe = state.fieldErrors ?? {};
  const localValue = d.startsAt ? d.startsAt.slice(0, 16) : "";

  return (
    <section className="animate-rise overflow-hidden rounded-[2rem] border border-brand/15 bg-paper shadow-[0_30px_80px_-50px_rgb(71_35_25/0.6)]">
      <div className="flex items-center justify-between border-b border-brand/10 px-6 py-4">
        <h2 className="font-display font-bold text-ink">{initial.id ? "تعديل الإعلان" : "إعلان جديد"}</h2>
        <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full text-ink/50 hover:bg-parchment">
          <X className="size-4" />
        </button>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <form action={action} className="space-y-5 p-6">
          {initial.id && <input type="hidden" name="id" value={initial.id} />}
          <input type="hidden" name="kind" value={d.kind} />

          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="النوع">
            {KIND_KEYS.map((k) => {
              const Icon = KIND_ICON[k];
              const active = d.kind === k;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    const defaults = KIND_DEFAULTS[k] ?? {};
                    setD((x) => ({
                      ...x,
                      kind: k,
                      linkUrl: x.linkUrl || defaults.linkUrl || "",
                      linkLabel: x.linkLabel || defaults.linkLabel || "",
                      pinned: defaults.pinned ?? x.pinned,
                    }));
                  }}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-bold transition active:scale-[0.97] ${
                    active ? "border-brand bg-sand/70 text-brand" : "border-brand/10 text-ink/55 hover:border-brand/30"
                  }`}
                >
                  <Icon className="size-5" />
                  {KINDS[k].label}
                </button>
              );
            })}
          </div>

          <Input label="العنوان" error={fe.title}>
            <input name="title" required maxLength={80} value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="أمسية شعرية: ليالي عكاظ" className={cls(fe.title)} autoFocus />
          </Input>

          <Input label="التفاصيل" hint={`${d.body.length}/280`} error={fe.body}>
            <textarea name="body" rows={3} maxLength={280} value={d.body} onChange={(e) => set("body", e.target.value)} placeholder="سطر أو سطران يكفيان." className={`${cls(fe.body)} resize-none`} />
          </Input>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="الموعد" hint="اختياري" error={fe.startsAt}>
              <input
                name="startsAt"
                type="datetime-local"
                value={localValue}
                onChange={(e) => set("startsAt", e.target.value ? `${e.target.value}:00.000Z` : null)}
                className={cls(fe.startsAt)}
              />
            </Input>
            <Input label="المكان" hint="اختياري" error={fe.location}>
              <input name="location" maxLength={80} value={d.location ?? ""} onChange={(e) => set("location", e.target.value)} placeholder="مدرج الكلية" className={cls(fe.location)} />
            </Input>
          </div>

          <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
            <Input label="رابط الزر" hint="اختياري" error={fe.linkUrl}>
              <input name="linkUrl" dir="ltr" maxLength={300} value={d.linkUrl ?? ""} onChange={(e) => set("linkUrl", e.target.value)} placeholder="/join أو https://…" className={`${cls(fe.linkUrl)} text-right`} />
            </Input>
            <Input label="نص الزر" error={fe.linkLabel}>
              <input name="linkLabel" maxLength={30} value={d.linkLabel ?? ""} onChange={(e) => set("linkLabel", e.target.value)} placeholder="التفاصيل" className={cls(fe.linkLabel)} />
            </Input>
          </div>

          <div className="flex flex-wrap gap-3">
            <Toggle name="published" checked={d.published} onChange={(v) => set("published", v)} label="منشور" />
            <Toggle name="pinned" checked={d.pinned} onChange={(v) => set("pinned", v)} label="مثبّت أولًا" />
          </div>

          {state.error && (
            <p role="alert" className="text-sm text-sienna">
              {state.error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button disabled={pending} className="inline-flex min-w-32 items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-paper transition hover:bg-brand-deep active:scale-[0.98] disabled:opacity-70">
              {pending ? <Loader2 className="size-5 animate-spin" /> : initial.id ? "حفظ" : "نشر الإعلان"}
            </button>
            <button type="button" onClick={onClose} className="rounded-full px-5 py-3 font-medium text-ink/60 hover:bg-parchment">
              إلغاء
            </button>
          </div>
        </form>

        <div className="border-t border-brand/10 bg-parchment/60 p-6 lg:border-t-0 lg:border-r">
          <p className="mb-4 text-xs font-bold text-ink/45">معاينة مباشرة</p>
          <div className="mx-auto max-w-md">
            <AnnouncementCard a={preview} featured preview />
          </div>
        </div>
      </div>
    </section>
  );
}

function Input({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-sm font-semibold text-ink">
        {label}
        {hint && <span className="text-xs font-normal text-ink/40">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-sienna">{error}</span>}
    </label>
  );
}

const cls = (error?: string) =>
  `block w-full rounded-2xl border bg-parchment/40 px-4 py-3 text-[0.95rem] text-ink placeholder:text-ink/35 outline-none transition focus:bg-paper focus:ring-4 ${
    error ? "border-sienna focus:ring-sienna/15" : "border-brand/15 focus:border-brand/60 focus:ring-gold/25"
  }`;

function Toggle({ name, checked, onChange, label }: { name: string; checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-brand/10 py-2 pr-2 pl-4 text-sm font-medium text-ink select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay">
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-10 rounded-full bg-sand transition peer-checked:bg-brand after:absolute after:top-1 after:right-1 after:size-4 after:rounded-full after:bg-paper after:shadow after:transition peer-checked:after:-translate-x-4" />
      {label}
    </label>
  );
}
