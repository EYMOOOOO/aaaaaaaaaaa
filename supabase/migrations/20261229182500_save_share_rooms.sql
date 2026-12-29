alter table public.saved_items
  add column if not exists share_code text;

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

  if new.share_code is not null and new.share_code !~ '^[A-Z]{6}$' then
    raise exception 'invalid_share_code'
      using errcode = '22023';
  end if;

  if exists (
    select 1
      from public.saved_item_unlimited_users
     where user_id = new.user_id
  ) then
    return new;
  end if;

  if new.share_code is null then
    select count(*)
      into item_count
      from public.saved_items
     where user_id = new.user_id
       and share_code is null;

    if item_count >= 15 then
      raise exception 'saved_items_limit_reached'
        using errcode = 'P0001';
    end if;
  else
    select count(*)
      into item_count
      from public.saved_items
     where user_id = new.user_id
       and share_code is not null;

    if item_count >= 1 then
      raise exception 'saved_room_limit_reached'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;
