begin;
select plan(48);

-- Diver B is inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

select columns_are(
  'public', 'profiles', array['id', 'display_name', 'locale', 'account_deleted'], 'profiles holds no email address'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'row level security is enabled on profiles'
);
select policies_are(
  'public', 'profiles', array['Everyone reads pseudonyms', 'Divers edit their own profile', 'Deleted accounts rename nothing'],
  'profiles has a read policy, an own-profile update policy and a deleted-account restriction'
);
select table_privs_are('public', 'profiles', 'anon', array['SELECT'], 'visitors can only select profiles');
select table_privs_are(
  'public', 'profiles', 'authenticated', array['SELECT'], 'divers can only select profiles table-wide'
);

-- Trigger
select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Plongeur 11111111', 'a new account gets a default pseudonym'
);
select is(
  (select locale from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'fr', 'a new profile speaks French by default'
);
select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Plongeur 22222222', 'every new account gets its own pseudonym'
);

-- Visitor
set local role anon;
select results_eq(
  $$select display_name from public.profiles
    where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')
    order by id$$,
  $$values ('Plongeur 11111111'::text), ('Plongeur 22222222'::text)$$,
  'a visitor reads every pseudonym'
);
select throws_ok(
  $$update public.profiles set display_name = 'Intrus'$$, '42501', null,
  'a visitor cannot update a profile'
);
reset role;

-- Diver A
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Plongeur 22222222', 'a diver reads another diver''s pseudonym'
);
select lives_ok(
  $$update public.profiles set display_name = 'Marin' where id = '11111111-1111-1111-1111-111111111111'$$,
  'a diver renames their own profile'
);
select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Marin', 'the new pseudonym is stored'
);
update public.profiles set display_name = 'Intrus' where id = '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$update public.profiles set id = '33333333-3333-3333-3333-333333333333'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a diver cannot change their profile id'
);
select throws_ok(
  $$insert into public.profiles (id, display_name) values (gen_random_uuid(), 'Faux')$$,
  '42501', null, 'a diver cannot insert a profile'
);
select throws_ok($$delete from public.profiles$$, '42501', null, 'a diver cannot delete a profile');
reset role;
select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Plongeur 22222222', 'a diver cannot rename another diver'
);

-- Diver B
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select throws_ok(
  $$update public.profiles set display_name = 'MARIN' where id = '22222222-2222-2222-2222-222222222222'$$,
  '23505', null, 'a pseudonym is unique whatever its capitals'
);
reset role;

-- Constraints
select throws_ok(
  $$update public.profiles set display_name = 'M' where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a one-character pseudonym is refused'
);
select throws_ok(
  $$update public.profiles set display_name = repeat('a', 31)
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a 31-character pseudonym is refused'
);
select throws_ok(
  $$update public.profiles set display_name = ' Marin' where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a leading space is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Ma\nrin' where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a line break is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Marin\u00A0'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym ending with a no-break space is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'\u00A0Marin'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym starting with a no-break space is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Mar\u200Bin'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a zero-width space is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Ma\u202Erin'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a right-to-left override is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Ma\u2028rin'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a line separator is refused'
);
select throws_ok(
  $$update public.profiles set display_name = E'Ma\u00ADrin'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a pseudonym with a soft hyphen is refused'
);
-- Appended to a taken pseudonym, a character that renders as nothing would make a look-alike of it.
select throws_ok(
  format(
    $$update public.profiles set display_name = %L where id = '22222222-2222-2222-2222-222222222222'$$,
    'Marin' || invisible
  ),
  '23514', null, format('a pseudonym ending with U+%s is refused', upper(to_hex(ascii(invisible))))
)
from unnest(array[
  E'͏', E'؜', E'ᅟ', E'឴', E'᠎', E'⠀', E'ㅤ', E'️', E'ﾠ', E'￰',
  E'\U0001BCA0', E'\U0001D173', E'\U000E0001', E'\U000E0041', E'\U000E0100', E'\U000E0FFF'
]) as invisible;
select lives_ok(
  $$update public.profiles set display_name = E'Marin \U0001F41F'
    where id = '22222222-2222-2222-2222-222222222222'$$,
  'a pseudonym with an emoji is accepted'
);
select lives_ok(
  $$update public.profiles set display_name = 'Zoé Lac' where id = '22222222-2222-2222-2222-222222222222'$$,
  'a pseudonym with accents and an inner space is accepted'
);
select throws_ok(
  $$update public.profiles set locale = 'fra' where id = '22222222-2222-2222-2222-222222222222'$$,
  '23514', null, 'a three-letter locale is refused'
);

-- Deletion
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
select matches(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  '^divers-[0-9]+$', 'deleting an account keeps its profile under a divers- name'
);

select * from finish();
rollback;
