-- ============================================================
-- نادي عكاظ — إثبات الدفع، مراجعة القادة، وإشعارات الهاتف
-- آمن لإعادة التشغيل (idempotent). يُشغَّل بعد schema.sql.
-- ============================================================

-- مراحل المنتسب:
--   pending        سجّل ولم يرفع إثبات الدفع (أو رُفض إثباته)
--   review         رفع الإثبات، بانتظار قائد
--   approved       قُبل الدفع: جاهز لاستلام البطاقة
--   card_delivered استلم البطاقة الورقية
alter table public.members drop constraint if exists members_status_check;
alter table public.members add constraint members_status_check
  check (status in ('pending', 'review', 'approved', 'card_delivered'));

alter table public.members
  add column if not exists access_hash       text,          -- sha256 لمفتاح سري يحفظه هاتف المنتسب فقط
  add column if not exists proof_path        text,          -- مسار الصورة في الحاوية الخاصة
  add column if not exists proof_uploaded_at timestamptz,
  add column if not exists reviewed_by       text,          -- بريد القائد
  add column if not exists reviewed_at       timestamptz,
  add column if not exists review_note       text check (review_note is null or char_length(review_note) <= 120),
  add column if not exists delivered_at      timestamptz;

create index if not exists members_status_idx on public.members (status);

-- ---------- اشتراكات الإشعارات ----------
-- اشتراك لكل جهاز: إما لمنتسب (member_id) أو لقائد (admin_email)
create table if not exists public.push_subscriptions (
  endpoint     text        primary key,
  p256dh       text        not null,
  auth         text        not null,
  member_id    text        references public.members (member_id) on delete cascade,
  admin_email  text        references public.admins (email) on delete cascade,
  created_at   timestamptz not null default now(),
  check ((member_id is null) <> (admin_email is null))
);
create index if not exists push_member_idx on public.push_subscriptions (member_id);
create index if not exists push_admin_idx on public.push_subscriptions (admin_email);
alter table public.push_subscriptions enable row level security;

revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

-- ---------- حاوية خاصة لصور الإثبات ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
