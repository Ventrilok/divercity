-- Shared pins of a dive site, edited like a wiki. A pin is never deleted for real: deleted_at is filled.
create type public.pin_type as enum ('wreck', 'structure', 'relief', 'fauna_flora', 'landmark', 'hazard', 'other');
create type public.depth_source as enum ('model', 'measured');

create table public.pins (
  id uuid primary key default gen_random_uuid(),
  site_id text not null references public.sites (id),
  name text not null,
  type public.pin_type not null,
  geom extensions.geography(Point, 4326) not null,
  depth_m numeric(4, 1),
  depth_source public.depth_source,
  note text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint pins_name_length check (char_length(name) between 1 and 80),
  -- At neither end: space, no-break, Ogham, en quad to hair, narrow no-break, math and ideographic spaces.
  constraint pins_name_trimmed check (
    name !~ '^[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]'
    and name !~ '[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]$'
  ),
  -- Nowhere: characters that render as nothing, as for pseudonyms.
  constraint pins_name_printable check (
    -- Controls, line and paragraph separators.
    name !~ '[\u0001-\u001F\u007F-\u009F\u2028\u2029]'
    -- Every default-ignorable code point of Unicode (DerivedCoreProperties.txt), in its order.
    and name !~ '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F]'
    and name !~ '[\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A]'
    and name !~ '[\U000E0000-\U000E0FFF]'
    -- Braille blank, drawn as an empty cell.
    and name !~ '\u2800'
  ),
  -- The Point type also accepts an empty point, which has no place on the map.
  constraint pins_geom_not_empty check (not extensions.st_isempty(geom::extensions.geometry)),
  constraint pins_note_length check (char_length(note) <= 2000),
  constraint pins_depth_positive check (depth_m > 0),
  constraint pins_depth_source_with_depth check ((depth_m is null) = (depth_source is null))
);

create index pins_site_live_idx on public.pins (site_id) where deleted_at is null;

alter table public.pins enable row level security;

revoke all on public.pins from anon, authenticated;
grant select on public.pins to anon, authenticated;
-- Authorship and dates are not writable by clients: the stamp_pin trigger sets them.
grant insert (site_id, name, type, geom, depth_m, depth_source, note) on public.pins to authenticated;
grant update (name, type, geom, depth_m, depth_source, note, deleted_at) on public.pins to authenticated;

create policy "Visitors read live pins" on public.pins
  for select to anon using (deleted_at is null);
-- Divers also read deleted pins: Postgres requires the updated row to stay readable by its author,
-- otherwise a soft delete fails.
create policy "Divers read all pins" on public.pins
  for select to authenticated using (true);
create policy "Divers create pins" on public.pins
  for insert to authenticated with check (true);
create policy "Divers edit live pins" on public.pins
  for update to authenticated using (deleted_at is null) with check (true);
-- A deleted pin keeps its deleter as last author, since nobody else may edit it. Postgres accepts a new row that
-- passes the check of any update policy: stamp_pin, not this check, refuses an edit that leaves the pin deleted.
create policy "Divers restore their own deletions" on public.pins
  for update to authenticated
  using (deleted_at is not null and updated_by = (select auth.uid())) with check (true);

create function public.stamp_pin() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.deleted_at := null;
  else
    -- A diver may only bring a deleted pin back. The owner, who has no session, may still edit it.
    if old.deleted_at is not null and new.deleted_at is not null and (select auth.uid()) is not null then
      raise exception 'a deleted pin can only be restored' using errcode = '42501';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    if old.deleted_at is null and new.deleted_at is not null then
      new.deleted_at := now();
    end if;
  end if;
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.stamp_pin() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account only empties the author,
-- which is not an edit and must not be stamped as one.
create trigger stamp_pin
  before insert or update of name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each row execute function public.stamp_pin();
