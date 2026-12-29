create table if not exists public.saved_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  code text not null default '',
  language text not null default 'javascript',
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.saved_codes enable row level security;

create policy "Users can read their saved code"
  on public.saved_codes
  for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert their saved code"
  on public.saved_codes
  for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their saved code"
  on public.saved_codes
  for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
