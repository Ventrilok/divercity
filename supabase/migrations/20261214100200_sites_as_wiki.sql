-- A site becomes a dive site edited by divers like a pin: a name, a description and one entry point, on a lake or
-- off every lake (a river), with authorship and soft deletion.

alter table public.sites
  drop column lake,
  drop column lake_level_m,
  drop column bounds,
  drop column tiles_url,
  -- Clients send no id: a new site gets a random one, which still matches sites_id_format.
  alter column id set default gen_random_uuid()::text,
  add column lake_id text references public.lakes (id),
  add column entry extensions.geography(Point, 4326),
  add column created_by uuid references public.profiles (id) on delete set null,
  add column updated_by uuid references public.profiles (id) on delete set null,
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz,
  add column description text not null default '';

-- Boudry plage's entry is the centre of the former Boudry map; divers can move it.
update public.sites
set lake_id = 'neuchatel', entry = extensions.st_point(6.873768, 46.952388, 4326)::extensions.geography
where id = 'boudry';

-- lake_id stays nullable: stamp_site sets the lake under the entry, and none for a site off every lake.
alter table public.sites
  alter column entry set not null,
  add constraint sites_name_length check (char_length(name) between 1 and 80),
  add constraint sites_name_clean check (public.is_clean_name(name)),
  add constraint sites_description_length check (char_length(description) <= 2000),
  -- The Point type also accepts an empty point, which has no place on the map.
  add constraint sites_entry_not_empty check (not extensions.st_isempty(entry::extensions.geometry));

-- One live name per lake, ignoring capitals, accents (combining marks U+0300-U+036F once decomposed) and
-- look-alike letters (fullwidth, mathematical), which NFKD also folds. A deleted site frees its name.
-- Sites off every lake share one name space: '' matches no lake id (lakes_id_format), so it groups only them.
create unique index sites_name_unique on public.sites (
  coalesce(lake_id, ''), lower(regexp_replace(normalize(name, nfkd), '[\u0300-\u036F]', '', 'g'))
) where deleted_at is null;

-- Visitors read the sites of the map, divers all of them, as for pins.
drop policy "Everyone reads sites" on public.sites;

-- Authorship, dates and the lake are not writable by clients: the stamp_site trigger sets them.
grant insert (name, entry, description) on public.sites to authenticated;
grant update (name, entry, description, deleted_at) on public.sites to authenticated;

create policy "Visitors read live sites" on public.sites
  for select to anon using (deleted_at is null);
-- Divers also read deleted sites: Postgres requires the updated row to stay readable by its author,
-- otherwise a soft delete fails.
create policy "Divers read all sites" on public.sites
  for select to authenticated using (true);
create policy "Divers create sites" on public.sites
  for insert to authenticated with check (true);
-- A deleted site stays deleted for divers: there is no restore rule, unlike pins.
create policy "Divers edit live sites" on public.sites
  for update to authenticated using (deleted_at is null) with check (true);

-- Restrictive, as for pins: a token outlives its account by up to an hour and must not act as "divers-N".
create policy "Deleted accounts create no sites" on public.sites
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));
-- Updates also cover deleting a site, which is a soft delete.
create policy "Deleted accounts edit no sites" on public.sites
  as restrictive for update to authenticated
  using (true)
  with check (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));

create function public.stamp_site() returns trigger
language plpgsql
set search_path = ''
as $$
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
      -- Its pins would vanish from every list.
      if exists (select 1 from public.pins where site_id = new.id and deleted_at is null) then
        raise exception 'a site with live pins cannot be deleted' using errcode = '23503';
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

revoke execute on function public.stamp_site() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account only empties the author,
-- which is not an edit and must not be stamped as one.
create trigger stamp_site
  before insert or update of name, entry, description, deleted_at on public.sites
  for each row execute function public.stamp_site();
