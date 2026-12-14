-- Grant table-level permissions to Supabase `anon` and `authenticated` roles.
-- Row-Level Security (RLS) policies still enforce who can read/write each row.

grant usage on schema public to anon, authenticated;

grant select, insert, update on public.users to authenticated;
grant select, insert, update, delete on public.assets to authenticated;
grant select, insert, update on public.user_library to authenticated;
grant select, insert on public.moderation_logs to authenticated;

-- Public storefront read access (still governed by RLS policies)
grant select on public.assets to anon;
grant select (id, creator_name, location, bio, portfolio_url) on public.users to anon;
