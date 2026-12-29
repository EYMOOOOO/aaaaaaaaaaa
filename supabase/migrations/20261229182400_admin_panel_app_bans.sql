create table if not exists public.app_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

insert into public.app_admin_users (user_id)
select user_id
from public.saved_item_unlimited_users
on conflict (user_id) do nothing;

alter table public.app_admin_users enable row level security;

create table if not exists public.app_banned_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  banned_at timestamptz not null default timezone('utc', now()),
  banned_by uuid not null references auth.users(id)
);

alter table public.app_banned_users enable row level security;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.app_admin_users
     where user_id = (select auth.uid())
  );
$$;

create or replace function public.current_user_is_app_banned()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.app_banned_users
     where user_id = (select auth.uid())
  );
$$;

revoke all on function public.current_user_is_admin() from public, anon;
revoke all on function public.current_user_is_app_banned() from public, anon;
grant execute on function public.current_user_is_admin() to authenticated;
grant execute on function public.current_user_is_app_banned() to authenticated;

create or replace function public.admin_list_users()
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  is_unlimited boolean,
  is_banned boolean,
  saved_count bigint,
  zip_count bigint,
  zip_bytes bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_admin() then
    raise exception 'admin_access_required' using errcode = '42501';
  end if;

  return query
  select
    users.id,
    users.email::text,
    users.created_at,
    exists (
      select 1 from public.saved_item_unlimited_users unlimited
      where unlimited.user_id = users.id
    ),
    exists (
      select 1 from public.app_banned_users banned
      where banned.user_id = users.id
    ),
    count(items.id),
    count(items.id) filter (where items.kind = 'zip'),
    coalesce(
      sum(
        case
          when items.kind = 'zip' and coalesce(objects.metadata ->> 'size', '') ~ '^[0-9]+$'
            then (objects.metadata ->> 'size')::numeric
          else 0
        end
      ),
      0
    )::bigint
  from auth.users users
  left join public.saved_items items on items.user_id = users.id
  left join storage.objects objects
    on objects.bucket_id = 'shared-zips'
    and objects.name = items.file_path
  group by users.id
  order by users.created_at desc;
end;
$$;

create or replace function public.admin_set_user_unlimited(
  target_user_id uuid,
  enabled boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_admin() then
    raise exception 'admin_access_required' using errcode = '42501';
  end if;

  if enabled then
    insert into public.saved_item_unlimited_users (user_id)
    values (target_user_id)
    on conflict (user_id) do nothing;
  else
    delete from public.saved_item_unlimited_users
    where user_id = target_user_id;
  end if;
end;
$$;

create or replace function public.admin_set_user_banned(
  target_user_id uuid,
  enabled boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.current_user_is_admin() then
    raise exception 'admin_access_required' using errcode = '42501';
  end if;
  if target_user_id = (select auth.uid()) then
    raise exception 'cannot_ban_admin_self' using errcode = '22023';
  end if;

  if enabled then
    insert into public.app_banned_users (user_id, banned_by)
    values (target_user_id, (select auth.uid()))
    on conflict (user_id) do nothing;
  else
    delete from public.app_banned_users
    where user_id = target_user_id;
  end if;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_set_user_unlimited(uuid, boolean) from public, anon;
revoke all on function public.admin_set_user_banned(uuid, boolean) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_user_unlimited(uuid, boolean) to authenticated;
grant execute on function public.admin_set_user_banned(uuid, boolean) to authenticated;

drop policy if exists "Users can read their saved items" on public.saved_items;
drop policy if exists "Users can insert their saved items" on public.saved_items;
drop policy if exists "Users can delete their saved items" on public.saved_items;

create policy "Users can read their saved items"
  on public.saved_items for select
  using (
    (select auth.uid()) = user_id
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
  );

create policy "Users can insert their saved items"
  on public.saved_items for insert
  with check (
    (select auth.uid()) = user_id
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
  );

create policy "Users can delete their saved items"
  on public.saved_items for delete
  using (
    (select auth.uid()) = user_id
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
  );

drop policy if exists "Users can upload ZIPs within their size limit" on storage.objects;
drop policy if exists "Users can read their own ZIP files" on storage.objects;
drop policy if exists "Users can delete their own ZIP files" on storage.objects;

create policy "Users can upload ZIPs within their size limit"
  on storage.objects for insert
  with check (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
    and (
      (select public.current_user_has_unlimited_saves())
      or (
        coalesce(metadata ->> 'size', '') ~ '^[0-9]+$'
        and (metadata ->> 'size')::numeric <= 1073741824
      )
    )
  );

create policy "Users can read their own ZIP files"
  on storage.objects for select
  using (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
  );

create policy "Users can delete their own ZIP files"
  on storage.objects for delete
  using (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
    and not (select public.current_user_is_app_banned())
  );
