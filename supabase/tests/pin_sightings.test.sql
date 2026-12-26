begin;
select plan(46);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'd@example.test');

-- A places a pin that B and C will see, one that nobody sees, one that is deleted, and 31 for the limit
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.pins (site_id, name, type, geom)
select 'pgtap-home', 'pgtap ' || name, 'wreck', 'SRID=4326;POINT(6.87 46.95)'
from unnest(array['seen', 'unseen', 'gone'] || array(select 'limit ' || i from generate_series(1, 31) as i)) as name;
update public.pins set deleted_at = now() where name = 'pgtap gone';
reset role;
-- A pin without author, as an import may leave
set local request.jwt.claims = '';
insert into public.pins (site_id, name, type, geom)
values ('pgtap-home', 'pgtap orphan', 'wreck', 'SRID=4326;POINT(6.87 46.95)');

-- Everything below runs in one transaction, where now() stands still: a day passes by moving the dates back.
update public.pins set created_at = now() - interval '9 days' where name = 'pgtap unseen';
create temp table pin_ids as select name, id from public.pins where site_id = 'pgtap-home';
grant select on pin_ids to anon, authenticated;
create temp table before as
  select id, to_jsonb(pins) as pin, (select count(*) from public.pin_revisions where pin_id = pins.id) as revisions
  from public.pins where name = 'pgtap seen';
-- The id of a test pin, readable by every role: visitors do not read deleted pins.
create function pg_temp.pin(wanted text) returns uuid language sql as
  $$select id from pin_ids where name = 'pgtap ' || wanted$$;

-- Rights
select ok((select relrowsecurity from pg_class where oid = 'public.pin_sightings'::regclass),
  'row level security is on');
select table_privs_are('public', 'pin_sightings', 'anon', array[]::text[], 'visitors have no right on the table');
select table_privs_are('public', 'pin_sightings', 'authenticated', array['SELECT', 'DELETE'],
  'divers may only read and delete');
select policies_are('public', 'pin_sightings', array['Divers read their own sightings',
  'Divers withdraw their own sightings', 'Deleted accounts withdraw no sightings'], 'there is no other rule');
select function_privs_are('public', 'confirm_sighting', array['uuid'], 'anon', array[]::text[],
  'visitors may not run confirm_sighting');
select function_privs_are('public', 'confirm_sighting', array['uuid'], 'authenticated', array['EXECUTE'],
  'divers may run confirm_sighting');
select function_privs_are('public', 'pin_sighting_counts', array[]::text[], 'anon', array['EXECUTE'],
  'visitors may read the counts');
select is((select count(*) from pg_proc where pronamespace = 'public'::regnamespace
  and proname in ('confirm_sighting', 'pin_sighting_counts')), 2::bigint, 'no overload can slip in');
select function_returns('public', 'pin_sighting_counts', array[]::text[], 'setof record', 'the counts are a list');
select is((select proargnames from pg_proc where oid = 'public.pin_sighting_counts()'::regprocedure),
  array['pin_id', 'divers', 'last_seen_at', 'since'], 'the counts name no diver');

-- Before any sighting
set local role anon;
select results_eq(
  $$select divers, last_seen_at, since from public.pin_sighting_counts() where pin_id = pg_temp.pin('unseen')$$,
  $$values (0::bigint, null::timestamptz, now() - interval '9 days')$$,
  'a pin never seen counts 0 divers since the day it was placed'
);
select throws_ok($$select public.confirm_sighting(pg_temp.pin('seen'))$$, '42501', null, 'a visitor cannot confirm');
select throws_ok($$select * from public.pin_sightings$$, '42501', null, 'a visitor cannot read the sightings');
select throws_ok($$delete from public.pin_sightings$$, '42501', null, 'a visitor cannot erase a sighting');
reset role;

-- B confirms, twice
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select is(public.confirm_sighting(pg_temp.pin('seen')), now(), 'the database sets the date and gives it back');
reset role;
update public.pin_sightings set seen_at = now() - interval '5 days' where pin_id = pg_temp.pin('seen');
set local role authenticated;
select is(public.confirm_sighting(pg_temp.pin('seen')), now(), 'seeing the pin again moves the date');
select results_eq(
  $$select divers, last_seen_at from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')$$,
  $$values (1::bigint, now())$$, 'and B still counts once'
);
select lives_ok($$select public.confirm_sighting(pg_temp.pin('orphan'))$$, 'a pin without author can be confirmed');

-- C saw it 3 days ago
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select public.confirm_sighting(pg_temp.pin('seen'));
reset role;
update public.pin_sightings set seen_at = now() - interval '3 days'
where diver_id = '33333333-3333-3333-3333-333333333333';
set local role anon;
select results_eq(
  $$select divers, last_seen_at from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')$$,
  $$values (2::bigint, now())$$, 'visitors see 2 divers and the latest date'
);
reset role;

-- A sighting is not an edit
select is((select to_jsonb(pins) from public.pins where name = 'pgtap seen'), (select pin from before),
  'a sighting changes nothing on the pin, its last edit included');
select is((select count(*) from public.pin_revisions where pin_id = pg_temp.pin('seen')),
  (select revisions from before), 'a sighting adds no line to the history');

-- What C can do beyond confirm_sighting: nothing on others, nothing by hand
set local role authenticated;
select results_eq($$select diver_id from public.pin_sightings$$,
  $$values ('33333333-3333-3333-3333-333333333333'::uuid)$$, 'a diver reads only their own sightings');
select throws_ok($$insert into public.pin_sightings (pin_id, diver_id)
  values (pg_temp.pin('unseen'), '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'a diver cannot insert a sighting by hand');
select throws_ok($$update public.pin_sightings set seen_at = now() + interval '1 year'$$,
  '42501', null, 'a diver cannot change a date by hand');
delete from public.pin_sightings where diver_id = '22222222-2222-2222-2222-222222222222';
reset role;
select is((select count(*) from public.pin_sightings where pin_id = pg_temp.pin('seen')), 2::bigint,
  'a diver cannot withdraw the sighting of another');

-- Refused pins
set local role authenticated;
select throws_ok($$select public.confirm_sighting(pg_temp.pin('gone'))$$,
  '23503', 'only a live pin can be confirmed', 'a deleted pin cannot be confirmed');
select throws_ok($$select public.confirm_sighting('99999999-9999-9999-9999-999999999999')$$,
  '23503', 'only a live pin can be confirmed', 'a pin that does not exist cannot be confirmed');
select throws_ok($$select public.confirm_sighting(null)$$,
  '23503', 'only a live pin can be confirmed', 'no pin at all cannot be confirmed');
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok($$select public.confirm_sighting(pg_temp.pin('seen'))$$,
  '42501', 'a diver cannot confirm their own pin', 'the author cannot confirm their own pin');
set local request.jwt.claims = '{"role": "authenticated"}';
select throws_ok($$select public.confirm_sighting(pg_temp.pin('seen'))$$,
  '42501', 'only a diver with an account can confirm a pin', 'a session without a diver cannot confirm');

-- C withdraws, then confirms again
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
delete from public.pin_sightings where pin_id = pg_temp.pin('seen');
select is((select divers from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')), 1::bigint,
  'a diver withdraws their own sighting, and only it, even without naming themselves');
select lives_ok($$select public.confirm_sighting(pg_temp.pin('seen'))$$, 'and can confirm again');

-- A deleted pin leaves the counts; restored, it finds its sightings again
reset role;
set local request.jwt.claims = '';
update public.pins set deleted_at = now() where name = 'pgtap seen';
set local role anon;
select is_empty($$select from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')$$,
  'a deleted pin is absent from the counts');
reset role;
update public.pins set deleted_at = null where name = 'pgtap seen';
set local role anon;
select is((select divers from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')), 2::bigint,
  'a restored pin counts its sightings again');
reset role;

-- D reaches the limit of 30 in 24 hours
set local role authenticated;
set local request.jwt.claims = '{"sub": "44444444-4444-4444-4444-444444444444", "role": "authenticated"}';
select lives_ok($$select public.confirm_sighting(pg_temp.pin('limit ' || i)) from generate_series(1, 30) as i$$,
  'a diver confirms 30 pins in a row');
select ok(
  exists (select from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and granted),
  'the transaction holds a lock until it ends, so requests at the same time count each other'
);
select throws_ok($$select public.confirm_sighting(pg_temp.pin('limit 31'))$$,
  'PT429', 'Too many sightings, try again tomorrow', 'the 31st is refused');
select is((select count(*) from public.pin_sightings), 30::bigint, 'and leaves nothing behind');
select lives_ok($$select public.confirm_sighting(pg_temp.pin('limit 1'))$$, 'one of the 30 can be seen again');
select lives_ok($$update public.pins set note = 'by D' where name = 'pgtap limit 31'$$,
  'the pin edit limit is separate');
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok($$select public.confirm_sighting(pg_temp.pin('limit 31'))$$, 'another diver has their own allowance');
reset role;
update public.pin_sightings set seen_at = now() - interval '24 hours'
where diver_id = '44444444-4444-4444-4444-444444444444' and pin_id = pg_temp.pin('limit 1');
set local role authenticated;
set local request.jwt.claims = '{"sub": "44444444-4444-4444-4444-444444444444", "role": "authenticated"}';
select lives_ok($$select public.confirm_sighting(pg_temp.pin('limit 31'))$$,
  'a sighting 24 hours old no longer counts towards the limit');
select throws_ok($$select public.confirm_sighting(pg_temp.pin('limit 1'))$$,
  'PT429', null, 'seeing an older pin again counts towards the limit');

-- B deletes their account: the sightings stay, and the token that outlives it does nothing more
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select public.delete_my_account();
select throws_ok($$select public.confirm_sighting(pg_temp.pin('unseen'))$$,
  '42501', 'only a diver with an account can confirm a pin', 'a deleted account''s token cannot confirm');
delete from public.pin_sightings;
select is((select count(*) from public.pin_sightings), 3::bigint,
  'a deleted account''s token cannot withdraw a sighting');
set local role anon;
select is((select divers from public.pin_sighting_counts() where pin_id = pg_temp.pin('seen')), 2::bigint,
  'the sightings of a deleted account still count');
reset role;

select * from finish();
rollback;
