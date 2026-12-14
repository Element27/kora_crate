-- Pre-launch waitlist table and privacy-preserving RPC helpers.
-- Anonymous callers can join and read the aggregate count without exposing emails.

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  position bigint generated always as identity not null unique,
  email text not null,
  role text not null check (role in ('developer', 'creator', 'curious')),
  focus text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists waitlist_email_lower_idx
  on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

-- Lock down direct table access from anon/authenticated; use RPCs below instead.
revoke all on public.waitlist from anon, authenticated;

create or replace function public.get_waitlist_count()
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer from public.waitlist;
$$;

create or replace function public.join_waitlist(
  p_email text,
  p_role text default 'developer',
  p_focus text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_role text;
  v_focus text;
  v_row public.waitlist%rowtype;
  v_total integer;
  v_already boolean := false;
begin
  v_email := lower(trim(coalesce(p_email, '')));
  if v_email = '' or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'Invalid email address';
  end if;

  v_role := case
    when p_role in ('developer', 'creator', 'curious') then p_role
    else 'developer'
  end;

  v_focus := left(trim(coalesce(p_focus, '')), 60);

  select *
    into v_row
    from public.waitlist
   where lower(email) = v_email
   limit 1;

  if found then
    v_already := true;
  else
    begin
      insert into public.waitlist (email, role, focus)
      values (v_email, v_role, v_focus)
      returning * into v_row;
    exception when unique_violation then
      v_already := true;
      select *
        into v_row
        from public.waitlist
       where lower(email) = v_email
       limit 1;
    end;
  end if;

  select count(*)::integer into v_total from public.waitlist;

  return jsonb_build_object(
    'already_joined', v_already,
    'position', v_row.position,
    'total_count', v_total,
    'entry', jsonb_build_object(
      'id', v_row.id,
      'email', v_row.email,
      'role', v_row.role,
      'focus', v_row.focus,
      'createdAt', v_row.created_at
    )
  );
end;
$$;

grant execute on function public.get_waitlist_count() to anon, authenticated;
grant execute on function public.join_waitlist(text, text, text) to anon, authenticated;
