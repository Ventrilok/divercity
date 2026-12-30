-- Useful places around the dive sites, from OpenStreetMap: defibrillators, parking, toilets and public transport stops.
-- No row comes with the migration: the owner loads and refreshes them (docs/administration.md).

create type public.place_kind as enum ('defibrillator', 'parking', 'toilets', 'stop');

create table public.places (
  -- OpenStreetMap's type and number, such as 'node/123': a number alone is not unique across its types.
  osm_id text primary key,
  kind public.place_kind not null,
  -- The described location for a defibrillator, the name for a stop; empty when OpenStreetMap has none.
  -- An empty cell of the imported file can arrive as null: nearest_places reads both alike.
  name text,
  -- As written in OpenStreetMap; null when unknown.
  opening_hours text,
  position extensions.geography(Point, 4326) not null,
  -- Shown with the credit to OpenStreetMap: nobody checks these places on the spot.
  collected_on date not null
);

-- Finds the places around a site without reading the whole table.
create index places_position_idx on public.places using gist (position);

alter table public.places enable row level security;

-- Only the owner writes, from the dashboard: clients only read.
revoke all on public.places from anon, authenticated;
grant select on public.places to anon, authenticated;

-- Open data, the same for everyone.
create policy "Everyone reads places" on public.places
  for select to anon, authenticated
  using (true);

-- The nearest place of each kind around a site, within the farthest distance worth showing for that kind.
-- Security invoker: the caller's own read rights are enough.
create function public.nearest_places(site text)
returns table (
  kind public.place_kind,
  name text,
  opening_hours text,
  lat double precision,
  lon double precision,
  distance_m double precision,
  collected_on date
)
language sql
stable
security invoker
set search_path = ''
as $$
  -- One row per kind: the first in the order below, so the nearest.
  select distinct on (places.kind)
    places.kind,
    coalesce(places.name, ''),
    nullif(places.opening_hours, ''),
    extensions.st_y(places.position::extensions.geometry),
    extensions.st_x(places.position::extensions.geometry),
    extensions.st_distance(places.position, sites.entry),
    places.collected_on
  from public.sites
  cross join (
    values
      ('defibrillator'::public.place_kind, 1000),
      ('parking', 400),
      ('toilets', 500),
      ('stop', 600)
  ) as reach (kind, max_distance_m)
  join public.places
    on places.kind = reach.kind
    and extensions.st_dwithin(places.position, sites.entry, reach.max_distance_m)
  -- Divers can read deleted sites, so the function leaves them out itself.
  where sites.id = site and sites.deleted_at is null
  -- The identifier decides between two places at the same distance, so the answer never changes between two reads.
  order by places.kind, extensions.st_distance(places.position, sites.entry), places.osm_id;
$$;

-- Postgres lets everyone run a new function: only the site's two roles need it.
revoke execute on function public.nearest_places(text) from public;
grant execute on function public.nearest_places(text) to anon, authenticated;
