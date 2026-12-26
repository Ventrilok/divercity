-- Changing a pin's type no longer resets its sightings: correcting « structure » into « statue » does not make it another
-- pin. Only its place and depth do. Same function as before, without the type.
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
    -- The sightings start again from zero when the pin is no longer where divers saw it: more than 3 m away, or more
    -- than 1 m deeper or shallower. Measured from the last reset and not from the previous edit, or a pin moved 2.9 m
    -- at a time would never reset. An unknown depth, on either side, resets nothing.
    if not extensions.st_dwithin(new.geom, old.sightings_reset_geom, 3)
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
