-- A pin's sightings start again from zero when it is no longer the one divers saw. No sighting is erased: those made
-- before the reset stop counting, so the owner can undo it.

-- When the sightings last started again (null: never, they count since the pin was placed), and the point and depth
-- the pin had then. Divers get no right to write them: their insert and update rights are given column by column.
alter table public.pins
  add column sightings_reset_at timestamptz,
  add column sightings_reset_geom extensions.geography(Point, 4326),
  add column sightings_reset_depth_m numeric(4, 1);

-- Existing pins are measured from where they are today. The pin triggers do not fire on these columns: no pin changes
-- author, date or history.
update public.pins set sightings_reset_geom = geom, sightings_reset_depth_m = depth_m;

-- A check rather than "not null": the generated types would ask the site for a value that stamp_pin always sets.
alter table public.pins
  add constraint pins_sightings_reset_geom_set check (sightings_reset_geom is not null);

-- Same as before, plus the reset.
create or replace function public.stamp_pin() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  site_entry extensions.geography;
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.deleted_at := null;
    -- A new pin's sightings start with it, at its point and depth.
    new.sightings_reset_at := null;
    new.sightings_reset_geom := new.geom;
    new.sightings_reset_depth_m := new.depth_m;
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
    -- The sightings start again from zero when the pin is no longer the one divers saw: another type, more than 3 m
    -- away, or more than 1 m deeper or shallower. Measured from the last reset and not from the previous edit, or a
    -- pin moved 2.9 m at a time would never reset. An unknown depth, on either side, resets nothing.
    if new.type is distinct from old.type
      or not extensions.st_dwithin(new.geom, old.sightings_reset_geom, 3)
      or abs(new.depth_m - old.sightings_reset_depth_m) > 1 then
      -- The clock, not now(): this edit may have started, then waited for a sighting of the pin as it was.
      new.sightings_reset_at := clock_timestamp();
      new.sightings_reset_geom := new.geom;
      new.sightings_reset_depth_m := new.depth_m;
    else
      new.sightings_reset_at := old.sightings_reset_at;
      new.sightings_reset_geom := old.sightings_reset_geom;
      -- A pin saved without a depth is measured from the first depth it gets.
      new.sightings_reset_depth_m := coalesce(old.sightings_reset_depth_m, new.depth_m);
    end if;
  end if;
  -- The share lock makes a site deletion running at the same time wait for this pin, or this pin wait for the
  -- deletion and then see the site deleted. The foreign key's own lock does not conflict with that update.
  if new.deleted_at is null then
    select entry into site_entry from public.sites where id = new.site_id and deleted_at is null for share;
    if not found then
      raise exception 'a live pin needs a live site' using errcode = '23503';
    end if;
    -- Every pin lies within 1 km of its site's entry (SITE_RADIUS_M in src/lib/nearest-sites.ts). Checked only when
    -- the pin is created, restored, moved or put on another site: a live pin already farther stays until then. A
    -- restore is checked as the site's entry may have moved while the pin was deleted, which no entry move counts.
    if (tg_op = 'INSERT'
        or old.deleted_at is not null
        or new.site_id is distinct from old.site_id
        or not extensions.st_equals(new.geom::extensions.geometry, old.geom::extensions.geometry))
      and not extensions.st_dwithin(new.geom, site_entry, 1000) then
      raise exception 'a pin must lie within 1 km of its site''s entry' using errcode = '23514';
    end if;
  end if;
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

-- Same as before, but a sighting counts only if it came after the last reset, and « Jamais revue depuis le … » starts
-- from that reset.
create or replace function public.pin_sighting_counts()
returns table (pin_id uuid, divers bigint, last_seen_at timestamptz, since timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select pins.id, count(sightings.diver_id), max(sightings.seen_at), coalesce(pins.sightings_reset_at, pins.created_at)
  from public.pins
  left join public.pin_sightings as sightings
    on sightings.pin_id = pins.id
    and (pins.sightings_reset_at is null or sightings.seen_at > pins.sightings_reset_at)
  where pins.deleted_at is null
  group by pins.id;
$$;
