begin;
select plan(30);

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'a@example.test');

select columns_are(
  'public', 'places', array['osm_id', 'kind', 'name', 'opening_hours', 'position', 'collected_on'],
  'places has the 6 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.places'::regclass),
  'row level security is enabled on places'
);
select policies_are('public', 'places', array['Everyone reads places'], 'places has only the read policy');
select table_privs_are('public', 'places', 'anon', array['SELECT'], 'visitors can only select places');
select table_privs_are('public', 'places', 'authenticated', array['SELECT'], 'divers can only select places');
select function_privs_are(
  'public', 'nearest_places', array['text'], 'anon', array['EXECUTE'], 'visitors can ask for the nearest places'
);
select function_privs_are(
  'public', 'nearest_places', array['text'], 'authenticated', array['EXECUTE'], 'divers can ask for the nearest places'
);
select function_privs_are(
  'public', 'nearest_places', array['text'], 'public', array[]::text[], 'no other role is given the function'
);
select isnt_definer('public', 'nearest_places', array['text'], 'nearest_places runs with the rights of its caller');

-- Sites in the Gulf of Guinea, far from any real place: the owner's loaded places cannot change the results.
insert into public.sites (id, name, entry) values
  ('places-near', 'Places near', 'SRID=4326;POINT(0 0)'),
  ('places-inside', 'Places inside', 'SRID=4326;POINT(1 0)'),
  ('places-outside', 'Places outside', 'SRID=4326;POINT(2 0)'),
  ('places-tie', 'Places tie', 'SRID=4326;POINT(3 0)'),
  ('places-deleted', 'Places deleted', 'SRID=4326;POINT(0 0)');
update public.sites set deleted_at = now() where id = 'places-deleted';

-- The dashboard imports a CSV through this function: the position is the text written in the file.
select lives_ok(
  $$insert into public.places
    select * from jsonb_populate_recordset(null::public.places, '[
      {"osm_id": "test/1", "kind": "defibrillator", "name": "Réception de l''hôtel", "opening_hours": "24/7",
       "position": "SRID=4326;POINT(0.001 0.002)", "collected_on": "2026-12-28"},
      {"osm_id": "test/2", "kind": "defibrillator", "name": "", "opening_hours": null,
       "position": "SRID=4326;POINT(0.004 0)", "collected_on": "2026-12-28"}
    ]')$$,
  'a position written as EWKT text is accepted'
);

-- Places at a given distance due east of a site, on the ellipsoid as nearest_places measures it.
insert into public.places (osm_id, kind, position, collected_on)
select 'test/' || kind || site || metres, kind::public.place_kind,
  extensions.st_project(sites.entry, metres, radians(90)), '2026-12-28'
from (values
  ('places-inside', 'defibrillator', 999), ('places-outside', 'defibrillator', 1001),
  ('places-inside', 'parking', 399), ('places-outside', 'parking', 401),
  ('places-inside', 'toilets', 499), ('places-outside', 'toilets', 501),
  ('places-inside', 'stop', 599), ('places-outside', 'stop', 601)
) as sample (site, kind, metres)
join public.sites on sites.id = sample.site;
insert into public.places (osm_id, kind, position, collected_on) values
  ('test/b', 'stop', 'SRID=4326;POINT(3.001 0)', '2026-12-28'),
  ('test/a', 'stop', 'SRID=4326;POINT(2.999 0)', '2026-12-28');
update public.places set name = osm_id where osm_id in ('test/a', 'test/b');
-- The two ways an empty cell of the file can arrive.
update public.places set name = null, opening_hours = '' where osm_id = 'test/defibrillatorplaces-inside999';

-- Visitor
set local role anon;
select results_eq(
  $$select kind::text, name, opening_hours, lat, lon, round(distance_m), collected_on
    from public.nearest_places('places-near')$$,
  $$values ('defibrillator', 'Réception de l''hôtel', '24/7', 0.002::float8, 0.001::float8, 248::float8,
            '2026-12-28'::date)$$,
  'a visitor reads the nearest of two places, with its position and distance'
);
select results_eq(
  $$select name, opening_hours from public.nearest_places('places-inside') where kind = 'defibrillator'$$,
  $$values (''::text, null::text)$$,
  'an empty name or empty opening hours read the same, however the import wrote them'
);
select results_eq(
  $$select kind::text, round(distance_m) from public.nearest_places('places-inside') order by 2$$,
  $$values ('parking', 399::float8), ('toilets', 499), ('stop', 599), ('defibrillator', 999)$$,
  'each kind shows just inside its distance'
);
select is_empty(
  $$select * from public.nearest_places('places-outside')$$, 'no kind shows just outside its distance'
);
select results_eq(
  $$select name from public.nearest_places('places-tie')$$, $$values ('test/a'::text)$$,
  'at the same distance, the identifier decides'
);
select is_empty($$select * from public.nearest_places('no-such-site')$$, 'an unknown site has no place');
select is_empty(
  $$select * from public.nearest_places('places-deleted')$$, 'a visitor gets no place for a deleted site'
);
select throws_ok(
  $$insert into public.places (osm_id, kind, position, collected_on)
    values ('test/9', 'stop', 'SRID=4326;POINT(0 0)', '2026-12-28')$$,
  '42501', null, 'a visitor cannot insert a place'
);
select throws_ok($$update public.places set name = 'x'$$, '42501', null, 'a visitor cannot update a place');
select throws_ok($$delete from public.places$$, '42501', null, 'a visitor cannot delete a place');
select throws_ok($$truncate public.places$$, '42501', null, 'a visitor cannot empty the table');
reset role;

-- Diver
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select results_eq(
  $$select name from public.nearest_places('places-near')$$, $$values ('Réception de l''hôtel'::text)$$,
  'a diver reads the nearest place'
);
select is_empty(
  $$select * from public.nearest_places('places-deleted')$$, 'a diver gets no place for a deleted site either'
);
select throws_ok(
  $$insert into public.places (osm_id, kind, position, collected_on)
    values ('test/9', 'stop', 'SRID=4326;POINT(0 0)', '2026-12-28')$$,
  '42501', null, 'a diver cannot insert a place'
);
select throws_ok($$update public.places set name = 'x'$$, '42501', null, 'a diver cannot update a place');
select throws_ok($$delete from public.places$$, '42501', null, 'a diver cannot delete a place');
select throws_ok($$truncate public.places$$, '42501', null, 'a diver cannot empty the table');
reset role;

-- Constraints (as postgres)
select throws_ok(
  $$insert into public.places (osm_id, kind, position, collected_on)
    values ('test/1', 'stop', 'SRID=4326;POINT(0 0)', '2026-12-28')$$,
  '23505', null, 'the same OpenStreetMap object is refused twice'
);
select throws_ok(
  $$insert into public.places (osm_id, kind, position, collected_on)
    values ('test/9', 'restaurant', 'SRID=4326;POINT(0 0)', '2026-12-28')$$,
  '22P02', null, 'an unknown kind is refused'
);
select throws_ok(
  $$insert into public.places (osm_id, kind, position) values ('test/9', 'stop', 'SRID=4326;POINT(0 0)')$$,
  '23502', null, 'a place without its date of collection is refused'
);

select * from finish();
rollback;
