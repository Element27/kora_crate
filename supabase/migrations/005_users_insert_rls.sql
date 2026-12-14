-- Allow authenticated users to insert their own row in public.users
-- (needed for `.upsert()` and for users created before 001_initial_schema.sql ran)

create policy "Users can insert their own profile"
  on public.users for insert
  with check (auth.uid()::text = auth_provider_id);
