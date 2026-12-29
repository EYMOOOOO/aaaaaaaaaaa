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
