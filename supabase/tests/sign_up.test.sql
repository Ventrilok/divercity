begin;
select plan(16);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test', '{"display_name": "Marin"}'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test', null);
select is((select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Marin', 'a sign-up gets the pseudonym chosen in the form');
select is((select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Plongeur 22222222', 'an account created without a pseudonym gets the automatic one');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'c@example.test', '{"display_name": "MARIN"}')$$,
  '23505', null, 'a sign-up cannot take a pseudonym that differs only by its capitals');
select is((select count(*) from auth.users where email = 'c@example.test'), 0::bigint,
  'a refused sign-up leaves no account');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('55555555-5555-5555-5555-555555555555', 'e@example.test', '{"display_name": "\uFF2Darin"}')$$,
  '23505', null, 'a sign-up cannot take a pseudonym that differs only by look-alike letters');
select throws_ok($$insert into auth.users (id, email, raw_user_meta_data) values
  ('44444444-4444-4444-4444-444444444444', 'd@example.test', '{"display_name": " Corail"}')$$,
  '23514', null, 'a sign-up with an invalid pseudonym is refused');
set local role anon;
select ok(public.display_name_taken('mARIN'), 'a visitor learns a pseudonym is taken, whatever its capitals');
select ok(public.display_name_taken(E'\uFF2Darin'), 'a visitor learns a pseudonym is taken, whatever its look-alike letters');
select ok(not public.display_name_taken('Corail'), 'a free pseudonym is reported free');
reset role;
select function_returns('public', 'display_name_taken', array['text'], 'boolean',
  'display_name_taken answers yes or no and nothing else');
select table_privs_are('auth', 'users', 'anon', array[]::text[], 'visitors have no right on accounts and addresses');
select table_privs_are('auth', 'users', 'authenticated', array[]::text[],
  'divers have no right on accounts and addresses');

select ok(not has_any_column_privilege('anon', 'auth.users', 'SELECT'), 'visitors cannot read any column of accounts');
select ok(not has_any_column_privilege('authenticated', 'auth.users', 'SELECT'), 'divers cannot read any column of accounts');
select ok(not has_any_column_privilege('anon', 'auth.identities', 'SELECT'), 'visitors cannot read any column of identities');
select ok(not has_any_column_privilege('authenticated', 'auth.identities', 'SELECT'), 'divers cannot read any column of identities');

select * from finish();
rollback;
