-- Creator RLS policies for managing own assets (Module 2)

create policy "Creators can view their own assets"
  on public.assets for select
  using (
    exists (
      select 1 from public.users u
      where u.id = assets.creator_id
        and u.auth_provider_id = auth.uid()::text
    )
  );

create policy "Creators can insert their own assets"
  on public.assets for insert
  with check (
    exists (
      select 1 from public.users u
      where u.id = assets.creator_id
        and u.auth_provider_id = auth.uid()::text
        and u.is_creator = true
        and u.is_suspended = false
    )
  );

create policy "Creators can update their own assets"
  on public.assets for update
  using (
    exists (
      select 1 from public.users u
      where u.id = assets.creator_id
        and u.auth_provider_id = auth.uid()::text
        and u.is_creator = true
        and u.is_suspended = false
    )
  );

create policy "Creators can delete zero-claim assets"
  on public.assets for delete
  using (
    claim_count = 0
    and exists (
      select 1 from public.users u
      where u.id = assets.creator_id
        and u.auth_provider_id = auth.uid()::text
        and u.is_creator = true
    )
  );
