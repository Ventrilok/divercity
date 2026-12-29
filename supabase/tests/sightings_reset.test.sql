begin;
select plan(33);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

-- One pin per case, 20 m deep, all placed by A and seen by B
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.pins (site_id, name, type, geom, depth_m)
select 'pgtap-home', 'pgtap ' || name, 'wreck', 'SRID=4326;POINT(6.87 46.95)', 20
from unnest(array['text', 'steps', 'far', 'one metre', 'deeper', 'shallower', 'type', 'no depth', 'deleted']) as name;
insert into public.pins (site_id, name, type, geom) values
  ('pgtap-home', 'pgtap late depth', 'wreck', 'SRID=4326;POINT(6.87 46.95)');
insert into public.pins (site_id, name, type, geom, depth_m, depth_typed) values
  ('pgtap-home', 'pgtap typed', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 12, true),
  ('pgtap-home', 'pgtap typed moved', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 12, true),
  ('pgtap-home', 'pgtap typed cleared', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 12, true);
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select count(public.confirm_sighting(id)) from public.pins where site_id = 'pgtap-home';

-- The point `metres` east of where every pin starts, and the divers counted on a pin
create function pg_temp.east(metres float) returns extensions.geography language sql as
  $$select extensions.st_project('SRID=4326;POINT(6.87 46.95)'::extensions.geography, metres, radians(90))$$;
create function pg_temp.divers(wanted text) returns bigint language sql as
  $$select divers from public.pin_sighting_counts()
    where pin_id = (select id from public.pins where name = 'pgtap ' || wanted)$$;

select is(pg_temp.divers('text'), 1::bigint, 'the sighting counts before any change');
select is((select sightings_reset_at from public.pins where name = 'pgtap text'), null, 'a new pin was never reset');

update public.pins set name = 'pgtap text', note = 'a new note' where name = 'pgtap text';
select is(pg_temp.divers('text'), 1::bigint, 'a new name or note resets nothing');

-- Distance, from the last reset
update public.pins set geom = pg_temp.east(2.9) where name = 'pgtap steps';
select is(pg_temp.divers('steps'), 1::bigint, 'a move of 2.9 m resets nothing');
update public.pins set geom = pg_temp.east(5.8) where name = 'pgtap steps';
select is(pg_temp.divers('steps'), 0::bigint, 'a second one does: the distance runs from the last reset');
select ok(
  (select extensions.st_dwithin(sightings_reset_geom, pg_temp.east(5.8), 0.01) from public.pins
   where name = 'pgtap steps'),
  'the next distance is measured from the new point'
);
update public.pins set geom = pg_temp.east(3.1) where name = 'pgtap far';
select is(pg_temp.divers('far'), 0::bigint, 'a move of 3.1 m resets the count');

-- Depth
update public.pins set depth_m = 21 where name = 'pgtap one metre';
select is(pg_temp.divers('one metre'), 1::bigint, 'a depth 1 m away resets nothing');
update public.pins set depth_m = 21.1 where name = 'pgtap one metre';
select is(pg_temp.divers('one metre'), 0::bigint, 'the depth too is measured from the last reset');
update public.pins set depth_m = 21.1 where name = 'pgtap deeper';
select is(pg_temp.divers('deeper'), 0::bigint, 'a depth 1.1 m deeper resets the count');
update public.pins set depth_m = 18.9 where name = 'pgtap shallower';
select is(pg_temp.divers('shallower'), 0::bigint, 'and 1.1 m shallower');
update public.pins set depth_m = null where name = 'pgtap no depth';
select is(pg_temp.divers('no depth'), 1::bigint, 'a depth that could not be read resets nothing');
update public.pins set depth_m = 20 where name = 'pgtap late depth';
select is(pg_temp.divers('late depth'), 1::bigint, 'nor does the first depth of a pin that had none');
update public.pins set depth_m = 21.1 where name = 'pgtap late depth';
select is(pg_temp.divers('late depth'), 0::bigint, 'the next one is measured from it');

-- Depth typed by a diver
update public.pins set depth_m = 30 where name = 'pgtap typed';
select is(pg_temp.divers('typed'), 1::bigint, 'a typed depth corrected from 12 to 30 m resets nothing');
update public.pins set depth_m = 20, depth_typed = false where name = 'pgtap typed';
select is(pg_temp.divers('typed'), 1::bigint, 'nor does the map''s depth replacing a typed one');
update public.pins set depth_m = 21 where name = 'pgtap typed';
select is(pg_temp.divers('typed'), 1::bigint, 'the map''s depth is then measured from itself: 1 m resets nothing');
update public.pins set depth_m = 30, depth_typed = true where name = 'pgtap typed';
select is(pg_temp.divers('typed'), 1::bigint, 'nor does a typed depth replacing the map''s');
update public.pins set depth_m = 20, depth_typed = false where name = 'pgtap typed';
update public.pins set depth_m = 22 where name = 'pgtap typed';
select is(pg_temp.divers('typed'), 0::bigint, 'the map''s depth going from 20 to 22 m still resets the count');
update public.pins set geom = pg_temp.east(4) where name = 'pgtap typed moved';
select is(pg_temp.divers('typed moved'), 0::bigint, 'a typed pin moved 4 m resets the count');
update public.pins set depth_m = null, depth_typed = false where name = 'pgtap typed cleared';
select is(pg_temp.divers('typed cleared'), 1::bigint, 'a typed depth taken away resets nothing');
update public.pins set depth_m = 20 where name = 'pgtap typed cleared';
select is(pg_temp.divers('typed cleared'), 1::bigint, 'nor does the map''s depth that comes later');

-- Type
update public.pins set type = 'statue' where name = 'pgtap type';
select is(pg_temp.divers('type'), 1::bigint, 'another type resets nothing');

-- What a reset leaves
select results_eq(
  $$select last_seen_at, since from public.pin_sighting_counts()
    where pin_id = (select id from public.pins where name = 'pgtap far')$$,
  $$select null::timestamptz, sightings_reset_at from public.pins where name = 'pgtap far'$$,
  'a reset pin reads as never seen since the reset'
);
select ok(
  (select sightings_reset_at > (select seen_at from public.pin_sightings where pin_id = pins.id)
   from public.pins where name = 'pgtap far'),
  'the reset is dated by the clock, after a sighting this edit may have waited for'
);

-- Deleted, then restored
update public.pins set deleted_at = now() where name = 'pgtap deleted';
update public.pins set deleted_at = null where name = 'pgtap deleted';
select is(pg_temp.divers('deleted'), 1::bigint, 'a pin deleted then restored keeps its count');

-- What a diver may write
select throws_ok($$update public.pins set sightings_reset_at = null where name = 'pgtap far'$$,
  '42501', null, 'a diver cannot undo a reset');
select throws_ok($$update public.pins set sightings_reset_geom = geom where name = 'pgtap far'$$,
  '42501', null, 'nor change the point it is measured from');
select throws_ok($$update public.pins set sightings_reset_depth_m = 1 where name = 'pgtap far'$$,
  '42501', null, 'nor the depth');
reset role;

-- Nothing is erased
select is(
  (select count(*) from public.pin_sightings
   where pin_id in (select id from public.pins where site_id = 'pgtap-home')),
  13::bigint, 'a reset erases no sighting'
);
-- Seen again: moved past the reset by hand, as now() stands still in this transaction.
update public.pin_sightings set seen_at = clock_timestamp()
where pin_id = (select id from public.pins where name = 'pgtap far');
select is(pg_temp.divers('far'), 1::bigint, 'a sighting after the reset counts');

-- The query of docs/administration.md, only the id 123 replaced. The pin is reset by a move, seen, then reset by
-- mistake: undoing the mistake brings back the second sighting and not the first.
set local request.jwt.claims = '';
insert into public.pin_sightings (pin_id, diver_id, seen_at)
select id, '11111111-1111-1111-1111-111111111111', now() - interval '1 day' from public.pins where name = 'pgtap far';
update public.pins set geom = pg_temp.east(8) where name = 'pgtap far';
select is(pg_temp.divers('far'), 0::bigint, 'a second reset hides the sighting made after the first');
update public.pins as pin
set sightings_reset_at = (revision.snapshot ->> 'sightings_reset_at')::timestamptz
from public.pin_revisions as revision
where revision.id = (
  select max(id) from public.pin_revisions
  where snapshot ->> 'name' = 'pgtap far'
    and id < (select max(id) from public.pin_revisions where snapshot ->> 'name' = 'pgtap far')
) and pin.id = revision.pin_id;
select is(pg_temp.divers('far'), 1::bigint, 'the owner undoes the last reset only');

select * from finish();
rollback;
