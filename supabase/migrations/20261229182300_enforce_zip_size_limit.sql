drop policy if exists "Users can upload their own ZIP files" on storage.objects;

create policy "Users can upload ZIPs within their size limit"
  on storage.objects
  for insert
  with check (
    bucket_id = 'shared-zips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_google_user())
    and (
      (select public.current_user_has_unlimited_saves())
      or (
        coalesce(metadata ->> 'size', '') ~ '^[0-9]+$'
        and (metadata ->> 'size')::numeric <= 1073741824
      )
    )
  );
