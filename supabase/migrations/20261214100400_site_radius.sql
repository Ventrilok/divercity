-- Every live pin lies on a live site within 1 km of its entry: a pin is refused beyond it, and so is an entry move
-- that would leave pins beyond it.

create or replace function public.stamp_site() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  stranded bigint;
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
    new.deleted_at := null;
  else
    -- Deletion is final for divers. The owner, who has no session, may still edit or restore a site.
    if old.deleted_at is not null and (select auth.uid()) is not null then
      raise exception 'a deleted site cannot be changed' using errcode = '42501';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    if old.deleted_at is null and new.deleted_at is not null then
      new.deleted_at := now();
      -- Its pins would vanish from every list. The row lock taken for this update makes a pin written at the
      -- same time wait in stamp_pin, so this check sees it.
      if exists (select 1 from public.pins where site_id = new.id and deleted_at is null) then
        raise exception 'a site with live pins cannot be deleted' using errcode = '23503';
      end if;
    end if;
    -- A moved entry must keep every live pin of the site within 1 km (SITE_RADIUS_M in src/lib/nearest-sites.ts).
    -- The row lock taken for this update makes a pin written at the same time wait in stamp_pin, so the count
    -- sees it. DC001 is ours, so the client tells this refusal apart; the detail gives the count for its message.
    if not extensions.st_equals(new.entry::extensions.geometry, old.entry::extensions.geometry) then
      select count(*) into stranded from public.pins
      where site_id = new.id and deleted_at is null and not extensions.st_dwithin(geom, new.entry, 1000);
      if stranded > 0 then
        raise exception '% pin(s) would lie more than 1 km from the new entry', stranded
          using errcode = 'DC001', detail = stranded::text;
      end if;
    end if;
  end if;
  -- The lake is the one under the entry; lake rectangles overlap at the shores, so the smallest one wins.
  -- Off every lake, such as on a river, the site has none.
  new.lake_id := (
    select id from public.lakes
    where extensions.st_covers(bounds, new.entry)
    order by extensions.st_area(bounds), id
    limit 1
  );
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

-- Same as before, plus: a live pin needs a live site, within 1 km of its entry.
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
