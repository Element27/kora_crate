-- KoraCrate MVP v1.0 Initial Schema
-- Designed with `auth_provider_id` on `public.users` so auth can migrate
-- cleanly from Supabase Auth to Clerk without breaking foreign keys.

create extension if not exists "pgcrypto";

-- 1. Unified Users Table
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_provider_id text unique not null,
  email text unique not null,
  role text not null default 'DEVELOPER' check (role in ('DEVELOPER', 'ADMIN')),
  is_creator boolean not null default false,
  creator_name text unique,
  location text,
  bio text check (char_length(bio) <= 280),
  portfolio_url text,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Assets Table
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users(id) on delete cascade,
  slug text unique not null,
  title text not null check (char_length(title) between 5 and 80),
  description text not null,
  category text not null check (
    category in (
      '2D Tilesets',
      'Sprites & Characters',
      'Audio & SFX',
      'UI & Environments',
      'Parallax & Backgrounds'
    )
  ),
  tags text[] not null default '{}',
  engines text[] not null default '{}',
  tech_specs jsonb not null default '{}'::jsonb,
  license_type text not null check (license_type in ('CC0', 'COMMERCIAL_INDIE')),
  current_version text not null default 'v1.0',
  file_size_bytes bigint not null default 0,
  private_zip_key text,
  preview_urls text[] not null default '{}',
  audio_preview_urls text[] not null default '{}',
  status text not null default 'DRAFT' check (
    status in (
      'DRAFT',
      'PENDING_REVIEW',
      'PUBLISHED',
      'REJECTED',
      'ARCHIVED',
      'SUSPENDED'
    )
  ),
  rejection_reason text,
  is_featured boolean not null default false,
  claim_count integer not null default 0,
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_assets_status_published
  on public.assets (status, is_featured desc, published_at desc);
create index if not exists idx_assets_category on public.assets (category);
create index if not exists idx_assets_creator on public.assets (creator_id);

-- 3. User Library (Frozen License Snapshots)
create table if not exists public.user_library (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  asset_id uuid not null references public.assets(id) on delete cascade,
  licensed_as text not null check (licensed_as in ('CC0', 'COMMERCIAL_INDIE')),
  claimed_version text not null,
  claimed_at timestamptz not null default now(),
  last_downloaded_at timestamptz,
  unique (user_id, asset_id)
);

-- 4. Moderation Audit Logs
create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  admin_id uuid not null references public.users(id) on delete restrict,
  action text not null check (action in ('APPROVED', 'REJECTED', 'SUSPENDED', 'FEATURED')),
  notes text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.users enable row level security;
alter table public.assets enable row level security;
alter table public.user_library enable row level security;
alter table public.moderation_logs enable row level security;

-- Basic RLS Policies (Supabase Auth phase)
create policy "Users can view their own profile"
  on public.users for select
  using (auth.uid()::text = auth_provider_id);

create policy "Users can update their own profile"
  on public.users for update
  using (auth.uid()::text = auth_provider_id);

create policy "Public can view published assets"
  on public.assets for select
  using (status = 'PUBLISHED');

create policy "Users can view their own library"
  on public.user_library for select
  using (
    exists (
      select 1 from public.users u
      where u.id = user_library.user_id
        and u.auth_provider_id = auth.uid()::text
    )
  );

-- Auto-create public.users row when a Supabase Auth user signs up
create or replace function public.handle_new_supabase_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (auth_provider_id, email)
  values (new.id::text, new.email)
  on conflict (auth_provider_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_supabase_user();
