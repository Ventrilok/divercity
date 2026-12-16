begin;
select plan(16);

-- Own sites and pins only: the owner's local data never decides a result here.
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'a@example.test');

-- The detail a refused statement carries, which pgTAP's throws_ok does not check.
create function pg_temp.detail_of(statement text) returns text
language plpgsql
as $$
declare
  detail text;
begin
  execute statement;
  return null;
exception when others then
  get stacked diagnostics detail = pg_exception_detail;
  return detail;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';

-- Site A on Lake Neuchâtel, and two sites 999 m and 1001 m north of its entry
insert into public.sites (name, entry) values ('pgtap radius', 'SRID=4326;POINT(6.7573 46.8788)');
insert into public.sites (name, entry)
select 'pgtap radius ' || d, extensions.st_project(entry, d, 0) from public.sites, unnest(array[999, 1001]) as d
where name = 'pgtap radius';

-- Creating a pin
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom)
    select id, 'pgtap 999', 'wreck', extensions.st_project(entry, 999, 0) from public.sites where name = 'pgtap radius'$$,
  'a pin 999 m from its site''s entry is accepted'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    select id, 'pgtap 1001', 'wreck', extensions.st_project(entry, 1001, 0) from public.sites where name = 'pgtap radius'$$,
  '23514', 'a pin must lie within 1 km of its site''s entry', 'a pin 1001 m from its site''s entry is refused'
);

-- Moving a pin to another site
insert into public.pins (site_id, name, type, geom)
select id, 'pgtap centre', 'wreck', entry from public.sites where name = 'pgtap radius';
select throws_ok(
  $$update public.pins set site_id = (select id from public.sites where name = 'pgtap radius 1001')
    where name = 'pgtap centre'$$,
  '23514', null, 'a pin cannot move to a site whose entry is 1001 m away'
);
select lives_ok(
  $$update public.pins set site_id = (select id from public.sites where name = 'pgtap radius 999')
    where name = 'pgtap centre'$$,
  'a pin moves to a site whose entry is 999 m away'
);
update public.pins set site_id = (select id from public.sites where name = 'pgtap radius') where name = 'pgtap centre';

-- Moving a pin's point
select throws_ok(
  $$update public.pins set geom = (select extensions.st_project(entry, 1001, pi()) from public.sites
                                   where name = 'pgtap radius')
    where name = 'pgtap centre'$$,
  '23514', null, 'a pin cannot be moved 1001 m from its site''s entry'
);
select lives_ok(
  $$update public.pins set geom = (select extensions.st_project(entry, 999, pi()) from public.sites
                                   where name = 'pgtap radius')
    where name = 'pgtap centre'$$,
  'a pin is moved 999 m from its site''s entry'
);

-- Moving a site's entry: its pins now lie 999 m north and 999 m south of it
select throws_ok(
  $$update public.sites set entry = extensions.st_project(entry, 100, pi() / 2) where name = 'pgtap radius'$$,
  'DC001', '2 pin(s) would lie more than 1 km from the new entry',
  'an entry move that leaves pins more than 1 km away is refused'
);
select is(
  pg_temp.detail_of(
    $$update public.sites set entry = extensions.st_project(entry, 100, pi() / 2) where name = 'pgtap radius'$$
  ),
  '2', 'the refusal gives the number of pins, for the diver''s message'
);
select lives_ok(
  $$update public.sites set entry = extensions.st_project(entry, 10, pi() / 2) where name = 'pgtap radius'$$,
  'an entry move that keeps every pin within 1 km is accepted'
);
-- A deleted pin no longer belongs to the map: it never holds a site back.
update public.pins set deleted_at = now() where name = 'pgtap centre';
select lives_ok(
  $$update public.sites set entry = extensions.st_project(entry, 900, 0) where name = 'pgtap radius'$$,
  'a deleted pin does not count against an entry move'
);

-- A deleted pin comes back only within 1 km: its site's entry may have moved away meanwhile
insert into public.sites (name, entry) values ('pgtap restore', 'SRID=4326;POINT(6.7800 46.8950)');
insert into public.pins (site_id, name, type, geom)
select id, 'pgtap restored', 'wreck', extensions.st_project(entry, 900, 0) from public.sites where name = 'pgtap restore';
update public.pins set deleted_at = now() where name = 'pgtap restored';
update public.sites set entry = extensions.st_project(entry, 900, pi()) where name = 'pgtap restore';
select throws_ok(
  $$update public.pins set deleted_at = null where name = 'pgtap restored'$$,
  '23514', null, 'a deleted pin now more than 1 km from its site''s entry cannot be restored'
);

-- A site off every lake, on the Aare in Bern
select lives_ok(
  $$insert into public.sites (name, entry) values ('pgtap Aare', 'SRID=4326;POINT(7.4600 46.9480)')$$,
  'a site whose entry is outside every lake is created'
);
select is(
  (select lake_id from public.sites where name = 'pgtap Aare'), null::text, 'a site outside every lake has no lake'
);
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom, depth_m, depth_source)
    select id, 'pgtap river', 'wreck', entry, 4.5, 'measured' from public.sites where name = 'pgtap Aare'$$,
  'a pin on a site with no lake is accepted, with its typed depth'
);
select throws_ok(
  $$insert into public.sites (name, entry) values ('PGTAP aare', 'SRID=4326;POINT(6.1300 46.2040)')$$,
  '23505', null, 'two sites with no lake cannot share a live name'
);
select lives_ok(
  $$insert into public.sites (name, entry) values ('pgtap Aare', 'SRID=4326;POINT(6.7700 46.8900)')$$,
  'a site on a lake may take the name of a site with no lake'
);
reset role;

select * from finish();
rollback;
