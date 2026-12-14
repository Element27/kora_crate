-- Full-Text Search index for KoraCrate storefront discovery (FR-4.2)
-- Maintained via trigger because `array_to_string` is STABLE in PostgreSQL
-- (cannot be used inside a GENERATED ALWAYS AS ... STORED expression).

alter table public.assets
  add column if not exists search_vector tsvector;

create or replace function public.assets_search_vector_update()
returns trigger
language plpgsql
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(array_to_string(new.tags, ' '), '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'C');
  return new;
end;
$$;

drop trigger if exists trg_assets_search_vector on public.assets;
create trigger trg_assets_search_vector
  before insert or update of title, tags, description
  on public.assets
  for each row
  execute function public.assets_search_vector_update();

-- Backfill any existing rows
update public.assets
set search_vector =
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(array_to_string(tags, ' '), '')), 'B') ||
  setweight(to_tsvector('english', coalesce(description, '')), 'C');

create index if not exists idx_assets_search_vector
  on public.assets using gin (search_vector);
