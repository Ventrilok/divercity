begin;
select plan(13);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test');

-- The trigger fires on exactly the columns a diver may edit
select set_eq(
  $$select a.attname::text from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
    where t.tgrelid = 'public.pins'::regclass and t.tgname = 'limit_pin_writes'$$,
  $$select attname::text from pg_attribute
    where attrelid = 'public.pins'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  'limit_pin_writes fires on every column a diver may edit'
);
select set_eq(
  $$select a.attname::text from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
    where t.tgrelid = 'public.pins'::regclass and t.tgname = 'serialize_pin_writes'$$,
  $$select attname::text from pg_attribute
    where attrelid = 'public.pins'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  'serialize_pin_writes fires on every column a diver may edit'
);

-- A makes 60 writes: one creation then 59 edits
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $outer$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap limit 0', 'wreck', 'SRID=4326;POINT(6.87 46.95)');
    do $loop$
    begin
      for i in 1..59 loop
        update public.pins set name = 'pgtap limit ' || i where name like 'pgtap limit %';
      end loop;
    end
    $loop$$outer$,
  'a diver makes 60 pin writes in a row'
);
reset role;
select is(
  (select count(*) from public.pin_revisions
   where changed_by = '11111111-1111-1111-1111-111111111111'),
  60::bigint, 'the 60 writes of A are in the history'
);
-- The lock makes the other requests of A wait for this transaction, so they count its lines.
select ok(
  exists (select from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and granted),
  'after a diver writes, the transaction holds a lock until it ends'
);

set local role authenticated;
select throws_ok(
  $$update public.pins set name = 'pgtap limit over' where name like 'pgtap limit %'$$,
  'PT429', 'Too many pin changes, try again in a few minutes', 'the 61st write of A is refused'
);

-- B has their own allowance
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
  $$update public.pins set name = 'pgtap limit by B' where name like 'pgtap limit %'$$,
  'another diver can still write'
);
reset role;

-- postgres with no session is not limited
set local request.jwt.claims = '';
select lives_ok(
  $$update public.pins set name = 'pgtap limit by admin' where name like 'pgtap limit %'$$,
  'a write without session is not limited'
);

-- Once A history is older than 10 minutes, A writes again
update public.pin_revisions set changed_at = changed_at - interval '11 minutes'
where changed_by = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$update public.pins set name = 'pgtap limit later' where name like 'pgtap limit %'$$,
  'A writes again once the old changes are 11 minutes old'
);
reset role;
select is(
  (select name from public.pins where name like 'pgtap limit %'),
  'pgtap limit later', 'the write after the delay was applied'
);

-- One statement writing 61 rows counts every row: it is refused and leaves nothing behind
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    select 'pgtap-home', 'pgtap bulk ' || i, 'wreck', 'SRID=4326;POINT(6.87 46.95)'
    from generate_series(1, 61) as i$$,
  'PT429', 'Too many pin changes, try again in a few minutes', 'one statement of 61 rows is refused'
);
reset role;
select is(
  (select count(*) from public.pins where created_by = '33333333-3333-3333-3333-333333333333'),
  0::bigint, 'the refused statement created no pin'
);
select is(
  (select count(*) from public.pin_revisions where changed_by = '33333333-3333-3333-3333-333333333333'),
  0::bigint, 'the refused statement left no history line'
);

select * from finish();
rollback;
