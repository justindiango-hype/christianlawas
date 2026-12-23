-- Christian Lawas site admin: tables, access rules and photo storage.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Only the account admin@christianlawas.ae can change anything.

create table if not exists public.site_content (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('weddings','maternity','portraits','spaces','events','about')),
  source text not null check (source in ('repo','storage')),
  ref text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists photos_category_position on public.photos (category, position);

-- One row holding what is live. The site build reads only this.
create table if not exists public.site_snapshot (
  id integer primary key check (id = 1),
  data jsonb not null,
  published_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'admin@christianlawas.ae'
$$;

alter table public.site_content  enable row level security;
alter table public.photos        enable row level security;
alter table public.site_snapshot enable row level security;

drop policy if exists "admin all" on public.site_content;
create policy "admin all" on public.site_content for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all" on public.photos;
create policy "admin all" on public.photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone reads live" on public.site_snapshot;
create policy "anyone reads live" on public.site_snapshot for select to anon, authenticated using (true);
drop policy if exists "admin writes live" on public.site_snapshot;
create policy "admin writes live" on public.site_snapshot for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Photo files
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;

drop policy if exists "admin uploads photos" on storage.objects;
create policy "admin uploads photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
drop policy if exists "admin changes photos" on storage.objects;
create policy "admin changes photos" on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_admin());
drop policy if exists "admin deletes photos" on storage.objects;
create policy "admin deletes photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- Table access (this project does not grant it by default).
-- Row-level rules above still limit writes to the admin account.
grant usage on schema public to anon, authenticated;
grant select on public.site_snapshot to anon;
grant select, insert, update, delete on public.site_snapshot, public.site_content, public.photos to authenticated;
