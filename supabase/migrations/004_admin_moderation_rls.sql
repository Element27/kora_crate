-- Admin Moderation & Curation RLS Policies (Module 3)

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where auth_provider_id = auth.uid()::text
      and role = 'ADMIN'
      and is_suspended = false
  );
$$;

-- Admins can view and update any user (for creator details and suspension)
create policy "Admins can view all users"
  on public.users for select
  using (public.is_admin());

create policy "Admins can update any user"
  on public.users for update
  using (public.is_admin());

-- Admins can view and update any asset (moderation queue, feature, suspend)
create policy "Admins can view all assets"
  on public.assets for select
  using (public.is_admin());

create policy "Admins can update any asset"
  on public.assets for update
  using (public.is_admin());

-- Admins can view and insert immutable moderation audit logs
create policy "Admins can view moderation logs"
  on public.moderation_logs for select
  using (public.is_admin());

create policy "Admins can insert moderation logs"
  on public.moderation_logs for insert
  with check (public.is_admin());
