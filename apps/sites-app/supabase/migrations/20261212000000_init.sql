-- نظام المواقع: الجداول والصلاحيات وسير الموافقات
-- Sites system: tables, row-level security and the approval workflow.

create extension if not exists pg_net;

-- ───────── Tables ─────────

create table public.sites (
  id    smallint primary key,
  name  text not null
);
insert into public.sites (id, name) values
  (1, 'الموقع 1'), (2, 'الموقع 2'), (3, 'الموقع 3'), (4, 'الموقع 4'), (5, 'الموقع 5');

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  full_name  text not null default '',
  role       text check (role in ('gm', 'pm', 'buy', 'site')),
  site_id    smallint references public.sites,
  created_at timestamptz not null default now(),
  constraint site_role_has_site check (role is distinct from 'site' or site_id is not null)
);

create table public.push_tokens (
  token      text primary key,
  user_id    uuid not null references auth.users on delete cascade,
  platform   text,
  updated_at timestamptz not null default now()
);

create table public.requests (
  id           bigint generated always as identity primary key,
  site_id      smallint not null references public.sites,
  created_by   uuid not null references public.profiles default auth.uid(),
  created_at   timestamptz not null default now(),
  items        jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  need_date    date,
  note         text not null default '',
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'done')),
  approved_at  timestamptz, approved_by uuid references public.profiles,
  rejected_at  timestamptz, rejected_by uuid references public.profiles, reason text,
  done_at      timestamptz, done_by uuid references public.profiles,
  cost         numeric(14, 2), vendor text
);
create index on public.requests (site_id, created_at desc);

create table public.transactions (
  id          bigint generated always as identity primary key,
  site_id     smallint not null references public.sites,
  kind        text not null check (kind in ('in', 'out')),
  amount      numeric(14, 2) not null check (amount > 0),
  description text not null default '',
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles default auth.uid(),
  request_id  bigint references public.requests on delete set null
);
create index on public.transactions (site_id, created_at desc);

-- ───────── Helpers ─────────

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function public.my_site() returns smallint
language sql stable security definer set search_path = public as
$$ select site_id from profiles where id = auth.uid() $$;

-- New sign-ups get a profile with no role. The very first account becomes the general manager.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  insert into profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when exists (select 1 from profiles where role = 'gm') then null else 'gm' end
  );
  return new;
end
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── Row-level security ─────────

alter table public.sites        enable row level security;
alter table public.profiles     enable row level security;
alter table public.push_tokens  enable row level security;
alter table public.requests     enable row level security;
alter table public.transactions enable row level security;

create policy "sites: read" on public.sites for select to authenticated using (true);
create policy "sites: gm writes" on public.sites for update to authenticated
  using (my_role() = 'gm') with check (my_role() = 'gm');

create policy "profiles: read" on public.profiles for select to authenticated using (true);
create policy "profiles: gm updates" on public.profiles for update to authenticated
  using (my_role() = 'gm') with check (my_role() = 'gm');
create policy "profiles: own name" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role is not distinct from my_role() and site_id is not distinct from my_site());

create policy "push: own tokens" on public.push_tokens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Each site sees only its own requests; GM, projects manager and purchasing see all.
create policy "requests: read" on public.requests for select to authenticated
  using (my_role() in ('gm', 'pm', 'buy') or (my_role() = 'site' and site_id = my_site()));
create policy "requests: site creates" on public.requests for insert to authenticated
  with check (my_role() = 'site' and site_id = my_site() and created_by = auth.uid() and status = 'pending');
create policy "requests: site cancels pending" on public.requests for delete to authenticated
  using (my_role() = 'site' and site_id = my_site() and status = 'pending');
-- Status changes go only through the functions below (no direct update policy).

-- Accounts: GM and projects manager see all sites; a site sees its own.
create policy "tx: read" on public.transactions for select to authenticated
  using (my_role() in ('gm', 'pm') or (my_role() = 'site' and site_id = my_site()));
create policy "tx: add" on public.transactions for insert to authenticated
  with check (created_by = auth.uid() and request_id is null and
              (my_role() in ('gm', 'pm') or (my_role() = 'site' and site_id = my_site())));

-- ───────── Workflow ─────────

create or replace function public.approve_request(req bigint) returns void
language plpgsql security definer set search_path = public as
$$
begin
  if my_role() <> 'pm' then raise exception 'فقط مدير المشاريع يوافق على الطلبات'; end if;
  update requests set status = 'approved', approved_at = now(), approved_by = auth.uid()
   where id = req and status = 'pending';
  if not found then raise exception 'الطلب غير موجود أو ليس بانتظار الموافقة'; end if;
end
$$;

create or replace function public.reject_request(req bigint, why text) returns void
language plpgsql security definer set search_path = public as
$$
begin
  if my_role() <> 'pm' then raise exception 'فقط مدير المشاريع يرفض الطلبات'; end if;
  update requests set status = 'rejected', rejected_at = now(), rejected_by = auth.uid(), reason = why
   where id = req and status = 'pending';
  if not found then raise exception 'الطلب غير موجود أو ليس بانتظار الموافقة'; end if;
end
$$;

-- Purchasing marks a request done; the cost is booked as an expense on the site's account.
create or replace function public.complete_request(req bigint, price numeric, supplier text) returns void
language plpgsql security definer set search_path = public as
$$
declare r requests;
begin
  if my_role() <> 'buy' then raise exception 'فقط مسئول المشتريات ينفذ الطلبات'; end if;
  update requests set status = 'done', done_at = now(), done_by = auth.uid(),
         cost = nullif(price, 0), vendor = nullif(supplier, '')
   where id = req and status = 'approved'
   returning * into r;
  if not found then raise exception 'الطلب غير موجود أو غير معتمد'; end if;
  if coalesce(price, 0) > 0 then
    insert into transactions (site_id, kind, amount, description, created_by, request_id)
    values (r.site_id, 'out', price,
            'مشتريات طلب رقم ' || r.id || coalesce(' · ' || nullif(supplier, ''), ''),
            auth.uid(), r.id);
  end if;
end
$$;

revoke execute on function public.approve_request, public.reject_request, public.complete_request from anon, public;
grant  execute on function public.approve_request, public.reject_request, public.complete_request to authenticated;

-- ───────── Push notifications ─────────
-- On every new request or status change, call the "notify" Edge Function.
-- It needs two Vault secrets (see SETUP.md): notify_url and notify_secret.

create or replace function public.request_changed() returns trigger
language plpgsql security definer set search_path = public as
$$
declare url text; secret text;
begin
  if tg_op = 'UPDATE' and new.status = old.status then return new; end if;
  select decrypted_secret into url    from vault.decrypted_secrets where name = 'notify_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'notify_secret';
  if url is null then return new; end if;
  perform net.http_post(
    url     := url,
    body    := jsonb_build_object('id', new.id, 'site_id', new.site_id, 'status', new.status),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', secret)
  );
  return new;
end
$$;
create trigger requests_notify after insert or update of status on public.requests
  for each row execute function public.request_changed();

-- ───────── Realtime (live updates in the app) ─────────
alter publication supabase_realtime add table public.requests, public.transactions, public.sites, public.profiles;
