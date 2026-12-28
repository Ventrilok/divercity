-- A diver chooses the site's water body: the lake whose rectangle covers the entry point was only a guess, wrong near
-- some shores and on rivers. Existing sites keep the one they have.

-- Any signed-in diver may choose it, as for the name. The rules on live sites and deleted accounts apply unchanged,
-- and the foreign key refuses a water body that does not exist (23503).
grant insert (lake_id), update (lake_id) on public.sites to authenticated;

-- Same as before, without the lake worked out from the entry: a site sent without a water body has none, and an edit
-- that does not name it, such as an entry move, keeps it.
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
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end;
$$;

-- The four site triggers now also fire on lake_id. Listed columns are exactly those divers may update: deleting an
-- account only empties the author, which is not an edit and must not be stamped, recorded, limited or wait.

-- A new water body signs and dates the edit.
drop trigger stamp_site on public.sites;
create trigger stamp_site
  before insert or update of name, entry, description, lake_id, deleted_at on public.sites
  for each row execute function public.stamp_site();

-- It adds a line to the site's history.
drop trigger record_site_revision on public.sites;
create trigger record_site_revision
  after insert or update of name, entry, description, lake_id, deleted_at on public.sites
  for each row execute function public.record_site_revision();

-- It counts in the 60 changes per 10 minutes.
drop trigger limit_site_writes on public.sites;
create trigger limit_site_writes
  after insert or update of name, entry, description, lake_id, deleted_at on public.sites
  for each statement execute function public.limit_site_writes();

-- It waits for the same diver's other changes, so that the limit counts them all.
drop trigger serialize_site_writes on public.sites;
create trigger serialize_site_writes
  before insert or update of name, entry, description, lake_id, deleted_at on public.sites
  for each statement execute function public.serialize_pin_writes();
