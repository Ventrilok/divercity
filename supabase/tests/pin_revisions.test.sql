begin;
select plan(30);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

select columns_are(
  'public', 'pin_revisions',
  array['id', 'pin_id', 'action', 'snapshot', 'changed_by', 'changed_at'],
  'pin_revisions has the 6 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.pin_revisions'::regclass),
  'row level security is enabled on pin_revisions'
);
select policies_are(
  'public', 'pin_revisions', array['Divers read history'], 'pin_revisions has one policy'
);
select table_privs_are('public', 'pin_revisions', 'anon', array[]::text[], 'visitors have no right on the history');
select table_privs_are(
  'public', 'pin_revisions', 'authenticated', array['SELECT'], 'divers can only read the history'
);
select ok(
  not has_sequence_privilege('anon', 'public.pin_revisions_id_seq', 'USAGE, SELECT, UPDATE'),
  'visitors have no right on the history numbering'
);
select ok(
  not has_sequence_privilege('authenticated', 'public.pin_revisions_id_seq', 'USAGE, SELECT, UPDATE'),
  'divers have no right on the history numbering'
);

-- The trigger fires on exactly the columns a diver may edit
select set_eq(
  $$select a.attname::text from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
    where t.tgrelid = 'public.pins'::regclass and t.tgname = 'record_pin_revision'$$,
  $$select attname::text from pg_attribute
    where attrelid = 'public.pins'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  'record_pin_revision fires on every column a diver may edit'
);

-- A creates, B renames, A soft-deletes
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap origin', 'wreck', 'SRID=4326;POINT(6.873768 46.952388)')$$,
  'a diver creates a pin while the history trigger is locked away from divers'
);
insert into public.pins (site_id, name, type, geom)
values ('pgtap-home', 'pgtap session', 'wreck', 'SRID=4326;POINT(6.87 46.95)');
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
  $$update public.pins set name = 'pgtap renamed' where name = 'pgtap origin'$$,
  'another diver renames the pin'
);
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$update public.pins set deleted_at = now() where name = 'pgtap renamed'$$,
  'a diver soft-deletes the pin'
);
reset role;

select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed')),
  3::bigint, 'creation, edit and deletion write one line each'
);
select is(
  array(select action::text from public.pin_revisions
        where pin_id = (select id from public.pins where name = 'pgtap renamed') order by id),
  array['create', 'update', 'delete'], 'the lines are create, update, delete in order'
);
select is(
  array(select changed_by from public.pin_revisions
        where pin_id = (select id from public.pins where name = 'pgtap renamed') order by id),
  array['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
        '11111111-1111-1111-1111-111111111111']::uuid[],
  'the authors are A, B, A'
);

-- The create line gives back the original pin
create temporary table created_pin on commit drop as
select (jsonb_populate_record(null::public.pins, snapshot)).*
from public.pin_revisions
where pin_id = (select id from public.pins where name = 'pgtap renamed') and action = 'create';
select is((select name from created_pin), 'pgtap origin', 'the create line keeps the original name');
select is((select type::text from created_pin), 'wreck', 'the create line keeps the type');
select is(
  (select extensions.st_astext(geom::extensions.geometry) from created_pin),
  'POINT(6.873768 46.952388)', 'the create line keeps the point'
);
select is(
  (select created_by from created_pin),
  '11111111-1111-1111-1111-111111111111'::uuid, 'the create line keeps the creator'
);
select is(
  (select snapshot ->> 'name' from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed') and action = 'update'),
  'pgtap renamed', 'the update line holds the new name'
);
select ok(
  (select snapshot ->> 'deleted_at' is not null from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed') and action = 'delete'),
  'the delete line holds the deletion date'
);

-- An edit by postgres with no session has no author. Claims are cleared for this case only.
set local request.jwt.claims = '';
update public.pins set name = 'pgtap session edited' where name = 'pgtap session';
select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap session edited')
     and action = 'update' and changed_by is null),
  1::bigint, 'an edit without session writes an update line with no author'
);

-- Access
set local role anon;
select throws_ok($$select * from public.pin_revisions$$, '42501', null, 'a visitor cannot read the history');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok(
  $$insert into public.pin_revisions (pin_id, action, snapshot)
    select id, 'update', '{}' from public.pins where name = 'pgtap renamed'$$,
  '42501', null, 'a diver cannot insert into the history'
);
select throws_ok(
  $$update public.pin_revisions set changed_by = null$$, '42501', null, 'a diver cannot update the history'
);
select throws_ok($$delete from public.pin_revisions$$, '42501', null, 'a diver cannot delete from the history');
reset role;

select throws_ok(
  $$delete from public.pins where name = 'pgtap renamed'$$,
  '23503', null, 'a pin with a history cannot be physically deleted'
);

-- A signed-in diver reads the history through the policy
set local role authenticated;
select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed')),
  3::bigint, 'a signed-in diver reads the whole history of a pin'
);
reset role;

-- Account deletion (A still the session user) is not an edit: no new line, the author kept
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed')),
  3::bigint, 'deleting an account adds no line to the history'
);
select is(
  (select count(*) from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed')
     and action in ('create', 'delete') and changed_by = '11111111-1111-1111-1111-111111111111'
     and (select display_name from public.profiles where id = changed_by) ~ '^divers-[0-9]+$'),
  2::bigint, 'the deleted account''s lines keep its id, now named divers-N'
);
select is(
  (select changed_by from public.pin_revisions
   where pin_id = (select id from public.pins where name = 'pgtap renamed') and action = 'update'),
  '22222222-2222-2222-2222-222222222222'::uuid, 'the other diver keeps their line'
);

select * from finish();
rollback;
