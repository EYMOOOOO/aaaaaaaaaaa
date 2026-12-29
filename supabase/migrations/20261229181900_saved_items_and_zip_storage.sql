create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('code', 'zip')),
  title text not null,
  code text,
  language text,
  file_path text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint saved_items_content_check check (
    (kind = 'code' and code is not null and language is not null and file_path is null)
    or (kind = 'zip' and code is null and language is null and file_path is not null)
  )
);

create index if not exists saved_items_user_created_idx
  on public.saved_items (user_id, created_at desc);

insert into public.saved_items (user_id, kind, title, code, language, created_at)
select user_id, 'code', 'Kaydedilmiş kod - ' || language, code, language, updated_at
from public.saved_codes
on conflict do nothing;

create or replace function public.is_google_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' -> 'providers') ? 'google', false)
      or coalesce(auth.jwt() -> 'app_metadata' ->> 'provider' = 'google', false);
$$;

alter table public.saved_items enable row level security;

create policy "Users can read their saved items"
  on public.saved_items
  for select
  using ((select auth.uid()) = user_id and (select public.is_google_user()));

create policy "Users can insert their saved items"
  on public.saved_items
  for insert
  with check ((select auth.uid()) = user_id and (select public.is_google_user()));

create policy "Users can delete their saved items"
  on public.saved_items
  for delete
  using ((select auth.uid()) = user_id and (select public.is_google_user()));

create table if not exists public.saved_item_unlimited_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.saved_item_unlimited_users enable row level security;

create or replace function public.current_user_has_unlimited_saves()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.saved_item_unlimited_users
     where user_id = (select auth.uid())
  );
$$;

revoke all on function public.current_user_has_unlimited_saves() from public, anon;
grant execute on function public.current_user_has_unlimited_saves() to authenticated;

create or replace function public.enforce_saved_items_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_count integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 0)
  );

  if exists (
    select 1
      from public.saved_item_unlimited_users
     where user_id = new.user_id
  ) then
    return new;
  end if;

  select count(*)
    into item_count
    from public.saved_items
   where user_id = new.user_id;

  if item_count >= 15 then
    raise exception 'saved_items_limit_reached'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger saved_items_limit_before_insert
  before insert on public.saved_items
  for each row execute function public.enforce_saved_items_limit();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'shared-zips',
  'shared-zips',
  false,
  52428800,
  array['application/zip', 'application/x-zip-compressed']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can upload their own ZIP files"
  on storage.objects
  for insert
  with check (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
  );

create policy "Users can read their own ZIP files"
  on storage.objects
  for select
  using (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
  );

create policy "Users can delete their own ZIP files"
  on storage.objects
  for delete
  using (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
  );
