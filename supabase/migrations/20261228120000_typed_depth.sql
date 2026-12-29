-- Where the map has no depth, a diver may type a pin's depth. The pin then says so.

-- False for every existing pin: their depths come from the map. No pin trigger fires, so no pin changes author, date
-- or history. A page open since before this column does not send it, and its new pins get the default.
alter table public.pins
  add column depth_typed boolean not null default false,
  -- A typed depth exists and is plausible. The database cannot read the map's tiles, so it cannot tell whether the map
  -- has a depth there. "is not null" is needed: a check whose result is null passes.
  add constraint pins_typed_depth_range check (
    not depth_typed or (depth_m is not null and depth_m between 0.1 and 400)
  );

-- Divers write it with the depth, when they create a pin and when they edit one.
grant insert (depth_typed), update (depth_typed) on public.pins to authenticated;

-- Same function as before, plus the rules for a typed depth.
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
    -- A pin that loses its depth is no longer typed. A page open since before this column clears the depth without
    -- naming depth_typed: the check above would refuse its save.
    if old.depth_typed and new.depth_m is null then
      new.depth_typed := false;
    end if;
    -- The sightings start again from zero when the pin is no longer where divers saw it: more than 3 m away, or more
    -- than 1 m deeper or shallower. Measured from the last reset and not from the previous edit, or a pin moved 2.9 m
    -- at a time would never reset. An unknown depth, on either side, resets nothing. Nor does a depth typed by a
    -- diver, on either side of the edit: correcting it does not move the pin.
    if not extensions.st_dwithin(new.geom, old.sightings_reset_geom, 3)
      or (not old.depth_typed and not new.depth_typed
        and abs(new.depth_m - old.sightings_reset_depth_m) > 1) then
      -- The clock, not now(): this edit may have started, then waited for a sighting of the pin as it was.
      new.sightings_reset_at := clock_timestamp();
      new.sightings_reset_geom := new.geom;
      new.sightings_reset_depth_m := new.depth_m;
    else
      new.sightings_reset_at := old.sightings_reset_at;
      new.sightings_reset_geom := old.sightings_reset_geom;
      -- A pin saved without a depth is measured from the first depth it gets. Around a typed depth, the reference
      -- follows the pin: the map's next depth is not compared with one a diver typed.
      new.sightings_reset_depth_m := case
        when old.depth_typed or new.depth_typed then new.depth_m
        else coalesce(old.sightings_reset_depth_m, new.depth_m)
      end;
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

-- The same four triggers, plus depth_typed. Listed columns are exactly those divers may update: deleting an account is
-- not an edit and must not be stamped, recorded, limited or wait.
drop trigger stamp_pin on public.pins;
create trigger stamp_pin
  before insert or update of site_id, name, type, geom, depth_m, depth_typed, note, deleted_at on public.pins
  for each row execute function public.stamp_pin();

drop trigger record_pin_revision on public.pins;
create trigger record_pin_revision
  after insert or update of site_id, name, type, geom, depth_m, depth_typed, note, deleted_at on public.pins
  for each row execute function public.record_pin_revision();

drop trigger limit_pin_writes on public.pins;
create trigger limit_pin_writes
  after insert or update of site_id, name, type, geom, depth_m, depth_typed, note, deleted_at on public.pins
  for each statement execute function public.limit_pin_writes();

drop trigger serialize_pin_writes on public.pins;
create trigger serialize_pin_writes
  before insert or update of site_id, name, type, geom, depth_m, depth_typed, note, deleted_at on public.pins
  for each statement execute function public.serialize_pin_writes();
