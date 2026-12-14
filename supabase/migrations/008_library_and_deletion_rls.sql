-- Module 5: Developer Library, Secure Delivery & Deletion Lifecycle

-- Allow users to update their own library rows (last_downloaded_at, claimed_version)
create policy "Users can update their own library"
  on public.user_library for update
  using (
    exists (
      select 1 from public.users u
      where u.id = user_library.user_id
        and u.auth_provider_id = auth.uid()::text
    )
  );

-- Allow claimers to view claimed assets even if ARCHIVED or SUSPENDED
create policy "Claimers can view their claimed assets"
  on public.assets for select
  using (
    exists (
      select 1
      from public.user_library ul
      join public.users u on u.id = ul.user_id
      where ul.asset_id = assets.id
        and u.auth_provider_id = auth.uid()::text
    )
  );

-- Atomic claim function:
-- Inserts into user_library with frozen license snapshot & increments claim_count
-- only once per (user_id, asset_id).
create or replace function public.claim_asset(p_asset_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_is_suspended boolean;
  v_asset record;
  v_inserted_id uuid;
begin
  select id, is_suspended
  into v_user_id, v_is_suspended
  from public.users
  where auth_provider_id = auth.uid()::text;

  if v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'USER_NOT_FOUND');
  end if;

  if v_is_suspended then
    return jsonb_build_object('ok', false, 'error', 'USER_SUSPENDED');
  end if;

  select id, status, license_type, current_version
  into v_asset
  from public.assets
  where id = p_asset_id;

  if not found or v_asset.status <> 'PUBLISHED' then
    return jsonb_build_object('ok', false, 'error', 'ASSET_UNAVAILABLE');
  end if;

  insert into public.user_library (user_id, asset_id, licensed_as, claimed_version)
  values (v_user_id, v_asset.id, v_asset.license_type, v_asset.current_version)
  on conflict (user_id, asset_id) do nothing
  returning id into v_inserted_id;

  if v_inserted_id is not null then
    update public.assets
    set claim_count = claim_count + 1
    where id = v_asset.id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'alreadyClaimed', v_inserted_id is null,
    'licensedAs', v_asset.license_type,
    'claimedVersion', v_asset.current_version
  );
end;
$$;

grant execute on function public.claim_asset(uuid) to authenticated;
