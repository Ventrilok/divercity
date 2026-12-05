create extension if not exists postgis with schema extensions;

create table public.sites (
  id text primary key,
  name text not null,
  lake text not null,
  lake_level_m numeric(6, 2) not null,
  bounds extensions.geography(Polygon, 4326) not null,
  tiles_url text not null,
  constraint sites_id_format check (id ~ '^[a-z0-9-]+$')
);

alter table public.sites enable row level security;

revoke all on public.sites from anon, authenticated;
grant select on public.sites to anon, authenticated;

create policy "Everyone reads sites" on public.sites
  for select to anon, authenticated
  using (true);

insert into public.sites (id, name, lake, lake_level_m, bounds, tiles_url)
values (
  'boudry',
  'Boudry plage',
  'Lac de Neuchâtel',
  429.30,
  extensions.st_transform(
    extensions.st_makeenvelope(2556400, 1199300, 2557600, 1201300, 2056),
    4326
  )::extensions.geography,
  '/tiles/boudry'
);
