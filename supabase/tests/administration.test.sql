begin;
select plan(9);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

-- A creates, B renames, A soft-deletes
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.pins (site_id, name, type, geom, depth_m)
values ('pgtap-home', 'pgtap admin origin', 'wreck', 'SRID=4326;POINT(6.873768 46.952388)', 12);
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
update public.pins set name = 'pgtap admin renamed', depth_m = 30, depth_typed = true
where name = 'pgtap admin origin';
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
update public.pins set deleted_at = now() where name = 'pgtap admin renamed';
reset role;
-- The first version as saved before divers could type a depth: its copy has no depth_typed.
update public.pin_revisions set snapshot = snapshot - 'depth_typed'
where action = 'create' and snapshot ->> 'name' = 'pgtap admin origin';

select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap admin renamed')),
  3::bigint, 'the pin has three history lines before the restoration'
);

-- The owner works in the SQL editor: postgres, no session. The query of docs/administration.md is run
-- word for word inside a with clause, to check the row it returns; only the id 123 is replaced by the id
-- of the create line of this pin.
set local request.jwt.claims = '';
with restored as (
update public.pins as pin
set name = old.name, type = old.type, geom = old.geom, depth_m = old.depth_m,
    depth_typed = coalesce(old.depth_typed, false), note = old.note, deleted_at = old.deleted_at
from public.pin_revisions as revision,
     jsonb_populate_record(null::public.pins, revision.snapshot) as old
where revision.id = (select id from public.pin_revisions where action = 'create'
                       and snapshot ->> 'name' = 'pgtap admin origin') and pin.id = revision.pin_id
returning pin.id, pin.name, pin.deleted_at
)
select is(
  (select count(*) from restored where name = 'pgtap admin origin' and deleted_at is null),
  1::bigint, 'the restoration returns the pin, with its first name and no deletion date'
);

select is(
  (select count(*) from public.pins where name = 'pgtap admin origin'),
  1::bigint, 'the pin found its first name again'
);
select is(
  (select deleted_at from public.pins where name = 'pgtap admin origin'),
  null, 'the pin is no longer deleted'
);
select ok(
  (select depth_m = 12 and not depth_typed from public.pins where name = 'pgtap admin origin'),
  'the pin found its first depth again, no longer marked as typed'
);
select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap admin origin')),
  4::bigint, 'the history gained one line'
);
select is(
  (select action::text from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap admin origin')
   order by id desc limit 1),
  'update', 'the new line is an update'
);
select is(
  (select changed_by from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap admin origin')
   order by id desc limit 1),
  null, 'the new line has no author'
);

-- The restored pin is visible again to visitors
set local role anon;
select is(
  (select count(*) from public.pins where name = 'pgtap admin origin'),
  1::bigint, 'a visitor sees the restored pin'
);
reset role;

select * from finish();
rollback;
