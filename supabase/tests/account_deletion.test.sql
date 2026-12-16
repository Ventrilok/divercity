begin;
select plan(38);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test', '{"display_name": "Alba"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test', '{"display_name": "Brume"}'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test', '{"display_name": "Cirrus"}'),
  ('44444444-4444-4444-4444-444444444444', 'd@example.test', '{"display_name": "Delta"}');

-- A creates two pins and deletes one
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.pins (site_id, name, type, geom) values
  ('pgtap-home', 'pgtap kept', 'wreck', 'SRID=4326;POINT(6.87 46.95)'),
  ('pgtap-home', 'pgtap gone', 'wreck', 'SRID=4326;POINT(6.88 46.95)');
update public.pins set deleted_at = now() where name = 'pgtap gone';
reset role;

insert into auth.sessions (id, user_id) values (gen_random_uuid(), '11111111-1111-1111-1111-111111111111');
-- The audit log stores the address unlinked to the account: only its actor_id ties it to A.
insert into auth.audit_log_entries (id, payload, instance_id) values
  (gen_random_uuid(), '{"action": "login", "actor_id": "11111111-1111-1111-1111-111111111111", "actor_username": "a@example.test", "log_type": "account"}',
   '00000000-0000-0000-0000-000000000000'),
  (gen_random_uuid(), '{"action": "user_deleted", "actor_id": "99999999-9999-9999-9999-999999999999", "actor_username": "admin@example.test", "log_type": "team", "traits": {"user_id": "11111111-1111-1111-1111-111111111111", "user_email": "a@example.test"}}',
   '00000000-0000-0000-0000-000000000000'),
  (gen_random_uuid(), '{"action": "login", "actor_id": "22222222-2222-2222-2222-222222222222", "actor_username": "b@example.test", "log_type": "account"}',
   '00000000-0000-0000-0000-000000000000');
create temp table history_before as
  select count(*) as n from public.pin_revisions
  where pin_id in (select id from public.pins where name like 'pgtap %');

-- A deletes their own account from the site
set local role authenticated;
select public.delete_my_account();
reset role;

select is((select count(*) from auth.users where id = '11111111-1111-1111-1111-111111111111'), 0::bigint,
  'delete_my_account removes the caller''s account');
select is((select count(*) from auth.users where id in (
  '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444')), 3::bigint, 'and no other');
select is((select count(*) from auth.sessions where user_id = '11111111-1111-1111-1111-111111111111'), 0::bigint,
  'every session of the deleted account is gone');
select is((select count(*) from auth.audit_log_entries where payload ->> 'actor_id' = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'the audit log no longer holds the address of the deleted account');
select is((select count(*) from auth.audit_log_entries where payload -> 'traits' ->> 'user_id' = '11111111-1111-1111-1111-111111111111'),
  0::bigint, 'the audit log of an admin deletion no longer names the deleted account');
select is((select count(*) from auth.audit_log_entries where payload ->> 'actor_id' = '22222222-2222-2222-2222-222222222222'),
  1::bigint, 'the audit log of another account stays');
select matches((select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  '^divers-[0-9]+$', 'the profile stays, renamed divers-N');
select ok((select account_deleted from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'the profile is marked as a deleted account');
select is((select created_by from public.pins where name = 'pgtap kept'),
  '11111111-1111-1111-1111-111111111111'::uuid, 'the pins keep their author');
select is((select count(*) from public.pin_revisions
  where pin_id in (select id from public.pins where name like 'pgtap %')),
  (select n from history_before), 'deleting an account adds no line to the history');

-- The token of the deleted account outlives it
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok($$insert into public.pins (site_id, name, type, geom)
  values ('pgtap-home', 'pgtap late', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '42501', 'new row violates row-level security policy "Deleted accounts create no pins" for table "pins"',
  'a deleted account''s token cannot create a pin');
select throws_ok($$update public.pins set note = 'late' where name = 'pgtap kept'$$,
  '42501', 'new row violates row-level security policy "Deleted accounts edit no pins" for table "pins"',
  'a deleted account''s token cannot edit a pin');
select throws_ok($$update public.pins set deleted_at = now() where name = 'pgtap kept'$$,
  '42501', 'new row violates row-level security policy "Deleted accounts edit no pins" for table "pins"',
  'a deleted account''s token cannot delete a pin');
select throws_ok($$update public.pins set deleted_at = null where name = 'pgtap gone'$$,
  '42501', 'new row violates row-level security policy "Deleted accounts edit no pins" for table "pins"',
  'a deleted account''s token cannot restore its own deletion');
select throws_ok($$update public.profiles set display_name = 'divers-999999'
  where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', 'new row violates row-level security policy "Deleted accounts rename nothing" for table "profiles"',
  'a deleted account''s token cannot rename its profile');
select lives_ok($$select public.delete_my_account()$$, 'calling it again deletes nothing');
set local request.jwt.claims = '{"role": "authenticated"}';
select lives_ok($$select public.delete_my_account()$$, 'a session without a diver deletes nothing');
reset role;
select is((select count(*) from auth.users where id in (
  '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444')), 3::bigint, 'and leaves other accounts alone');

-- Each deletion gets its own number, from the site or from the dashboard
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select public.delete_my_account();
reset role;
select isnt((select display_name from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'each deleted account gets its own divers- name');
delete from auth.users where id = '44444444-4444-4444-4444-444444444444';
select matches((select display_name from public.profiles where id = '44444444-4444-4444-4444-444444444444'),
  '^divers-[0-9]+$', 'deleting an account from the dashboard renames it divers-N too');

set local role anon;
select throws_ok($$select public.delete_my_account()$$, '42501', null, 'a visitor cannot delete an account');
reset role;

-- B is a live diver
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select throws_ok($$delete from auth.users where id = '33333333-3333-3333-3333-333333333333'$$,
  '42501', null, 'a diver cannot delete an account directly');
select throws_ok($$update public.profiles set display_name = 'Divers-Brume'
  where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a live diver cannot take a divers- name, whatever its capitals');
select throws_ok($$update public.profiles set account_deleted = true
  where id = '22222222-2222-2222-2222-222222222222'$$,
  '42501', null, 'a diver cannot mark a profile deleted');
select lives_ok($$update public.pins set note = 'still writing' where name = 'pgtap kept'$$,
  'a live diver still edits a pin of a deleted account');
select lives_ok($$update public.profiles set display_name = 'diverse'
  where id = '22222222-2222-2222-2222-222222222222'$$, 'a name that only starts like divers is accepted');
select lives_ok($$update public.profiles set display_name = 'Divers Plongeur'
  where id = '22222222-2222-2222-2222-222222222222'$$, 'a name with Divers and a space is accepted');
select lives_ok($$update public.profiles set display_name = 'divers'
  where id = '22222222-2222-2222-2222-222222222222'$$, 'divers alone is accepted');
reset role;

-- Look-alikes of "divers-": other hyphens, fullwidth letters
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('66666666-6666-6666-6666-666666666666', 'f@example.test', jsonb_build_object('display_name', E'divers\u20111'))$$,
  '23514', null, 'a sign-up cannot take divers with a non-breaking hyphen');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('77777777-7777-7777-7777-777777777777', 'g@example.test', jsonb_build_object('display_name', E'divers\u22121'))$$,
  '23514', null, 'a sign-up cannot take divers with a minus sign');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('88888888-8888-8888-8888-888888888888', 'h@example.test', jsonb_build_object('display_name', E'\uFF44\uFF49\uFF56\uFF45\uFF52\uFF53-1'))$$,
  '23514', null, 'a sign-up cannot take fullwidth divers-');
select throws_ok($$update public.profiles set display_name = '𝖣𝖨𝖵𝖤𝖱𝖲-1'
  where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a rename cannot take divers- in mathematical sans-serif capitals');
select throws_ok($$update public.profiles set display_name = E'DIVERS\uFF0D1'
  where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a rename cannot take divers with a fullwidth hyphen');

select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('55555555-5555-5555-5555-555555555555', 'e@example.test', '{"display_name": "divers-7"}')$$,
  '23514', null, 'a sign-up cannot take a divers- name');

select is((select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account'),
  1::bigint, 'there is exactly one delete_my_account, so no overload can slip in');
select function_returns('public', 'delete_my_account', array[]::text[], 'void',
  'delete_my_account takes no argument and returns nothing');
select sequence_privs_are('public', 'deleted_account_number', 'anon', array[]::text[],
  'visitors have no right on the deleted-account numbers');
select sequence_privs_are('public', 'deleted_account_number', 'authenticated', array[]::text[],
  'divers have no right on the deleted-account numbers');

select * from finish();
rollback;
