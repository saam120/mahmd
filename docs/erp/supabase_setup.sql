-- =====================================================================
--  فدوه للمقاولات — إعداد قاعدة بيانات Supabase
--  شغّل هذا الملف مرة واحدة في: Supabase Dashboard → SQL Editor → New query → Run
--  آمن لإعادة التشغيل (لا يحذف بيانات موجودة).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- الجداول ----------

-- حسابات المستخدمين: صف لكل حساب في Supabase Auth
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  username   text not null,
  role       text not null check (role in ('admin','pm','eng','store','proc','fin','labor','hr')),
  active     boolean not null default true,
  data       jsonb not null default '{}'::jsonb,   -- الاسم والمسمى الوظيفي والمشروع...
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_key on public.profiles (lower(username));

-- كل بيانات النظام: صف لكل سجل (مشروع، صنف، طلب، عامل، إشعار...)
create table if not exists public.records (
  collection text not null,
  id         text not null,
  data       jsonb not null,
  seq        bigserial,                              -- ترتيب الإضافة
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (collection, id)
);
create index if not exists records_seq_idx on public.records (seq);

-- ---------- دوال مساعدة للصلاحيات ----------

create or replace function public.fidwa_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.fidwa_is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active)
$$;

create or replace function public.fidwa_can_manage(target_role text) returns boolean
language sql stable security definer set search_path = public as $$
  -- المدير العام ومدير المشاريع: كل الحسابات. شئون الموظفين: كل الحسابات عدا المدير العام.
  select coalesce(public.fidwa_role() in ('admin','pm')
      or (public.fidwa_role() = 'hr' and target_role is distinct from 'admin'), false)
$$;

-- ---------- سياسات الوصول (RLS) ----------

alter table public.records  enable row level security;
alter table public.profiles enable row level security;

drop policy if exists records_all on public.records;
create policy records_all on public.records
  for all to authenticated
  using (public.fidwa_is_active())
  with check (public.fidwa_is_active());

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.fidwa_is_active());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (public.fidwa_can_manage(role));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using ((id = auth.uid() and public.fidwa_is_active()) or public.fidwa_can_manage(role))
  with check ((id = auth.uid() and public.fidwa_is_active()) or public.fidwa_can_manage(role));

-- لا حذف مباشر للحسابات: الحذف عبر fidwa_delete_user فقط
revoke delete on public.profiles from authenticated, anon;
revoke all on public.records, public.profiles from anon;

-- المستخدم العادي يغيّر اسم المستخدم والاسم فقط في حسابه، لا دوره ولا حالته
create or replace function public.fidwa_guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;           -- تعديلات لوحة التحكم مسموحة
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    if new.id <> old.id or new.email <> old.email then
      raise exception 'لا يمكن تغيير معرّف الحساب أو بريده';
    end if;
    if not public.fidwa_can_manage(old.role) then
      if new.role <> old.role or new.active <> old.active
         or coalesce(new.data->>'projectId','') <> coalesce(old.data->>'projectId','') then
        raise exception 'لا تملك صلاحية تغيير الدور أو الحالة أو المشروع';
      end if;
    end if;
  end if;
  if new.role = 'admin' and coalesce(public.fidwa_role(), '') not in ('admin','pm')
     and (tg_op = 'INSERT' or old.role <> 'admin')
     -- الاستثناء الوحيد: أول حساب في نظام فارغ (عبر fidwa_claim_first_admin)
     and not (tg_op = 'INSERT' and new.id = auth.uid() and not exists (select 1 from public.profiles)) then
    raise exception 'فقط المدير العام أو مدير المشاريع يمنح صلاحية المدير العام';
  end if;
  return new;
end $$;

drop trigger if exists fidwa_guard_profile on public.profiles;
create trigger fidwa_guard_profile before insert or update on public.profiles
  for each row execute function public.fidwa_guard_profile();

-- ---------- دوال يستدعيها النظام ----------

-- شاشة الدخول: تحويل اسم المستخدم إلى البريد المسجل في Supabase Auth
create or replace function public.fidwa_login_email(p_username text) returns text
language sql stable security definer set search_path = public as $$
  select email from public.profiles where lower(username) = lower(trim(p_username)) limit 1
$$;

-- أول دخول بعد الإعداد: أول حساب يدخل يصبح المدير العام (فقط إن لم يوجد أي حساب)
create or replace function public.fidwa_claim_first_admin(p_name text default 'المدير العام') returns boolean
language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if auth.uid() is null then return false; end if;
  lock table public.profiles in exclusive mode;
  if exists (select 1 from public.profiles) then return false; end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into public.profiles (id, email, username, role, active, data)
  values (auth.uid(), v_email, v_email, 'admin', true,
          jsonb_build_object('name', p_name, 'jobTitle', 'المدير العام', 'createdBy', 'النظام',
                             'createdAt', (extract(epoch from now()) * 1000)::bigint));
  return true;
end $$;

-- تغيير كلمة المرور: لحسابك، أو لحساب تديره
create or replace function public.fidwa_set_password(p_user uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare v_role text;
begin
  if length(coalesce(p_password, '')) < 6 then raise exception 'كلمة المرور يجب ألا تقل عن 6 أحرف'; end if;
  select role into v_role from public.profiles where id = p_user;
  if v_role is null then raise exception 'الحساب غير موجود'; end if;
  if not ((p_user = auth.uid() and public.fidwa_is_active()) or public.fidwa_can_manage(v_role)) then
    raise exception 'لا تملك صلاحية تغيير كلمة مرور هذا الحساب';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
                        updated_at = now()
   where id = p_user;
end $$;

-- حذف حساب (من Supabase Auth ومن الجدول)
create or replace function public.fidwa_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_role text;
begin
  select role into v_role from public.profiles where id = p_user;
  if v_role is null then return; end if;
  if p_user = auth.uid() then raise exception 'لا يمكنك حذف حسابك'; end if;
  if not public.fidwa_can_manage(v_role) then raise exception 'لا تملك صلاحية حذف هذا الحساب'; end if;
  delete from auth.users where id = p_user;
end $$;

revoke execute on function public.fidwa_set_password(uuid, text), public.fidwa_delete_user(uuid),
  public.fidwa_claim_first_admin(text) from public, anon;
grant execute on function public.fidwa_set_password(uuid, text), public.fidwa_delete_user(uuid),
  public.fidwa_claim_first_admin(text) to authenticated;
grant execute on function public.fidwa_login_email(text) to anon, authenticated;
grant select, insert, update, delete on public.records to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant usage, select on sequence public.records_seq_seq to authenticated;

-- ---------- التحديث الفوري بين الأجهزة (Realtime) ----------
alter table public.records  replica identity full;
alter table public.profiles replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'records') then
      alter publication supabase_realtime add table public.records;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'profiles') then
      alter publication supabase_realtime add table public.profiles;
    end if;
  end if;
end $$;
