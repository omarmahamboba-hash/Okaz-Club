-- ============================================================
-- نادي عكاظ الثقافي — قاعدة البيانات
-- الوصول من خادم الموقع فقط بمفتاح service role / secret key.
-- RLS مفعّل بلا سياسات، وصلاحيات anon/authenticated مسحوبة:
-- لا يستطيع أي زائر القراءة أو الكتابة مباشرة عبر واجهة Supabase العامة.
-- آمن لإعادة التشغيل (idempotent).
-- ============================================================

-- ---------- المنتسبون ----------
create table if not exists public.members (
  id          bigint generated always as identity primary key,
  member_id   text        not null unique,
  full_name   text        not null check (char_length(full_name) between 5 and 80),
  department  text        not null,
  level       text        not null,
  phone       text        not null unique check (phone ~ '^[234][0-9]{7}$'),
  committee   text        not null,
  skills      text        check (skills is null or char_length(skills) <= 300),
  status      text        not null default 'pending' check (status in ('pending', 'card_delivered')),
  created_at  timestamptz not null default now()
);
create index if not exists members_created_at_idx on public.members (created_at desc);
alter table public.members enable row level security;

-- الرقم التسلسلي للبطاقة: 0001، 0002…
create sequence if not exists public.member_serial;
create or replace function public.next_member_serial() returns text
language sql
as $$ select lpad(v::text, greatest(4, length(v::text)), '0') from nextval('public.member_serial') as v $$;
alter table public.members alter column member_id set default public.next_member_serial();

-- ---------- الإعلانات ----------
create table if not exists public.announcements (
  id          uuid        primary key default gen_random_uuid(),
  kind        text        not null check (kind in ('campaign', 'evening', 'event', 'notice')),
  title       text        not null check (char_length(title) between 3 and 80),
  body        text        not null default '' check (char_length(body) <= 280),
  starts_at   timestamptz,
  location    text        check (location is null or char_length(location) <= 80),
  link_url    text        check (link_url is null or link_url ~ '^(/|https://)'),
  link_label  text        check (link_label is null or char_length(link_label) <= 30),
  pinned      boolean     not null default false,
  published   boolean     not null default true,
  created_at  timestamptz not null default now()
);
alter table public.announcements enable row level security;

-- ---------- القادة المسموح لهم بدخول اللوحة ----------
-- حسابات خاصة بالنادي: الرئيس ينشئ حساب كل قائد (بريد + كلمة مرور) من اللوحة.
create table if not exists public.admins (
  email      text        primary key check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  name       text        check (name is null or char_length(name) <= 60),
  role       text        not null default 'leader' check (role in ('president', 'leader')),
  user_id    uuid        unique references auth.users (id) on delete set null,
  added_by   text,
  created_at timestamptz not null default now()
);
alter table public.admins add column if not exists user_id uuid unique references auth.users (id) on delete set null;
alter table public.admins enable row level security;

insert into public.admins (email, name, role)
values ('othman4360@gmail.com', 'عثمان بسيف', 'president')
on conflict (email) do update set role = 'president';

-- ---------- حدّ المحاولات (مشترك بين كل نسخ الخادم) ----------
create table if not exists public.rate_limits (
  key          text        primary key,
  hits         integer     not null,
  window_start timestamptz not null
);
alter table public.rate_limits enable row level security;

-- يعيد true إن كان الطلب مسموحًا، ويسجّله ذريًا
create or replace function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits integer;
begin
  insert into rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;

  -- تنظيف خفيف للمفاتيح القديمة
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_limit;
end;
$$;

-- ---------- الصلاحيات ----------
revoke all on public.members, public.announcements, public.rate_limits, public.admins from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.members, public.announcements, public.rate_limits, public.admins to service_role;
revoke all on sequence public.member_serial from anon, authenticated;
grant usage, select on sequence public.member_serial to service_role;
revoke execute on function public.next_member_serial() from public, anon, authenticated;
grant execute on function public.next_member_serial() to service_role;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- ---------- إعلان افتتاحي ----------
insert into public.announcements (kind, title, body, location, link_url, link_label, pinned)
select 'campaign', 'الحملة الكبرى للانتساب مفتوحة', 'سجّل في دقيقة واحصل على بطاقتك الرقمية فورًا.',
       'كلية الآداب والعلوم الإنسانية', '/join', 'انتسب الآن', true
where not exists (select 1 from public.announcements);
