-- A lake carries the map (level, bounds, tiles) and only the owner edits it. Lake Neuchâtel takes over the
-- Boudry site's map; sites become dive sites on a lake in a later migration.

create table public.lakes (
  id text primary key,
  name text not null,
  lake_level_m numeric(6, 2) not null,
  bounds extensions.geography(Polygon, 4326) not null,
  tiles_url text not null,
  constraint lakes_id_format check (id ~ '^[a-z0-9-]+$'),
  -- Clients append it to the site's own origin: only a folder under /tiles keeps the tiles on that host.
  constraint lakes_tiles_url_format check (tiles_url ~ '^/tiles/[a-z0-9-]+$')
);

alter table public.lakes enable row level security;

-- Adding a lake is data the owner inserts from the dashboard: clients only read.
revoke all on public.lakes from anon, authenticated;
grant select on public.lakes to anon, authenticated;

create policy "Everyone reads lakes" on public.lakes
  for select to anon, authenticated
  using (true);

-- The Boudry row gives the lake its name and level; the bounds grow to the whole lake, drawn by the new tiles.
insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
select
  'neuchatel',
  lake,
  lake_level_m,
  extensions.st_transform(
    extensions.st_makeenvelope(2538000, 1181000, 2572000, 1211000, 2056),
    4326
  )::extensions.geography,
  '/tiles/neuchatel'
from public.sites
where id = 'boudry';
