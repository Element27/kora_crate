-- Supabase Storage fallback buckets & RLS policies
-- Used automatically when external S3-compatible (R2/B2) env vars are not set.

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('koracrate-private-zips', 'koracrate-private-zips', false, 262144000),
  ('koracrate-public-previews', 'koracrate-public-previews', true, 10485760)
on conflict (id) do nothing;

-- Creators can upload to their own folder: creators/<dbUserId>/...
create policy "Creators can upload private zips"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'koracrate-private-zips'
    and exists (
      select 1 from public.users u
      where u.auth_provider_id = auth.uid()::text
        and u.is_creator = true
        and u.is_suspended = false
        and (storage.foldername(name))[1] = 'creators'
        and (storage.foldername(name))[2] = u.id::text
    )
  );

create policy "Creators can upload public previews"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'koracrate-public-previews'
    and exists (
      select 1 from public.users u
      where u.auth_provider_id = auth.uid()::text
        and u.is_creator = true
        and u.is_suspended = false
        and (storage.foldername(name))[1] = 'creators'
        and (storage.foldername(name))[2] = u.id::text
    )
  );

-- Public read access for preview media
create policy "Public can read preview media"
  on storage.objects for select
  using (bucket_id = 'koracrate-public-previews');

-- Admins can read/delete private zips; creators can delete their own zero-claim files
create policy "Admins and owners can read private zips"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'koracrate-private-zips'
    and (
      public.is_admin()
      or exists (
        select 1 from public.users u
        where u.auth_provider_id = auth.uid()::text
          and (storage.foldername(name))[2] = u.id::text
      )
      or exists (
        select 1
        from public.assets a
        join public.user_library ul on ul.asset_id = a.id
        join public.users u on u.id = ul.user_id
        where a.private_zip_key = storage.objects.name
          and a.status <> 'SUSPENDED'
          and u.auth_provider_id = auth.uid()::text
      )
    )
  );

create policy "Admins and owners can delete storage objects"
  on storage.objects for delete
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.users u
      where u.auth_provider_id = auth.uid()::text
        and (storage.foldername(name))[2] = u.id::text
    )
  );
