begin;
select plan(35);

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'a@example.test');

select columns_are(
  'public', 'lakes', array['id', 'name', 'lake_level_m', 'bounds', 'tiles_url', 'kind', 'created_at'],
  'lakes has the 7 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.lakes'::regclass),
  'row level security is enabled on lakes'
);
select policies_are('public', 'lakes', array['Everyone reads lakes'], 'lakes has only the read policy');
select table_privs_are('public', 'lakes', 'anon', array['SELECT'], 'visitors can only select lakes');
select table_privs_are('public', 'lakes', 'authenticated', array['SELECT'], 'divers can only select lakes');

-- Visitor
set local role anon;
select results_eq(
  $$select name, lake_level_m, tiles_url from public.lakes where id = 'neuchatel'$$,
  $$values ('Lac de Neuchâtel'::text, 429.30::numeric, '/tiles/neuchatel'::text)$$,
  'a visitor reads Lake Neuchâtel with its name, level and tiles'
);
select ok(
  (select extensions.st_covers(bounds, extensions.st_point(6.9293, 46.9900)::extensions.geography)
      and extensions.st_covers(bounds, extensions.st_point(6.8465, 46.8494)::extensions.geography)
      and not extensions.st_covers(bounds, extensions.st_point(8.54, 47.37)::extensions.geography)
   from public.lakes where id = 'neuchatel'),
  'a visitor reads bounds that cover Neuchâtel and Estavayer but not Zurich'
);
select throws_ok(
  $$insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
    select 'x', 'X', 1, bounds, '/x' from public.lakes$$,
  '42501', null, 'a visitor cannot insert a lake'
);
select throws_ok($$update public.lakes set name = 'x'$$, '42501', null, 'a visitor cannot update a lake');
select throws_ok($$delete from public.lakes$$, '42501', null, 'a visitor cannot delete a lake');
reset role;

-- Diver
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select results_eq(
  $$select name, lake_level_m, tiles_url from public.lakes where id = 'neuchatel'$$,
  $$values ('Lac de Neuchâtel'::text, 429.30::numeric, '/tiles/neuchatel'::text)$$,
  'a diver reads Lake Neuchâtel with its name, level and tiles'
);
select ok(
  (select extensions.st_covers(bounds, extensions.st_point(6.873768, 46.952388)::extensions.geography)
   from public.lakes where id = 'neuchatel'),
  'a diver reads bounds that cover Boudry'
);
select throws_ok(
  $$insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
    select 'x', 'X', 1, bounds, '/x' from public.lakes$$,
  '42501', null, 'a diver cannot insert a lake'
);
select throws_ok($$update public.lakes set name = 'x'$$, '42501', null, 'a diver cannot update a lake');
select throws_ok($$delete from public.lakes$$, '42501', null, 'a diver cannot delete a lake');
reset role;

-- Constraints (as postgres)
select throws_ok(
  $$insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
    select 'Lac X', 'X', 1, bounds, '/tiles/x' from public.lakes where id = 'neuchatel'$$,
  '23514', null, 'a lake id with capitals or spaces is refused'
);
-- The tiles address is appended to the site's origin: anything but a folder under /tiles could reach another host.
select throws_ok(
  $$insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
    select 'x', 'X', 1, bounds, '@evil.example/x' from public.lakes where id = 'neuchatel'$$,
  '23514', null, 'a tiles address outside /tiles/<id> is refused'
);
-- Other lakes may be added as data: only Neuchâtel comes with the migration.
select ok(exists(select 1 from public.lakes where id = 'neuchatel'), 'the migration adds Lake Neuchâtel');

-- Water bodies with or without a map (as postgres)
select results_eq(
  $$select kind::text, created_at from public.lakes where id = 'neuchatel'$$,
  $$values ('lake'::text, null::timestamptz)$$,
  'a lake from before the migration is a lake, with no creation date'
);
select lives_ok(
  $$insert into public.lakes (id, name, kind) values ('pgtap-etang', 'pgtap L''Étang', 'pond')$$,
  'a water body without a map is accepted'
);
select results_eq(
  $$select kind::text, created_at, num_nonnulls(lake_level_m, bounds, tiles_url)
    from public.lakes where id = 'pgtap-etang'$$,
  $$values ('pond'::text, now(), 0)$$,
  'a water body added later has a creation date'
);
select throws_ok(
  $$insert into public.lakes (id, name, kind) values ('pgtap-x', 'pgtap X', 'sea')$$,
  '22P02', null, 'an unknown kind is refused'
);
select throws_ok(
  $$update public.lakes set lake_level_m = null where id = 'neuchatel'$$,
  '23514', null, 'a map without its level is refused'
);
select throws_ok(
  $$update public.lakes set bounds = null where id = 'neuchatel'$$,
  '23514', null, 'a map without its extent is refused'
);
select throws_ok(
  $$update public.lakes set tiles_url = null where id = 'neuchatel'$$,
  '23514', null, 'a map without its files is refused'
);
select throws_ok(
  $$update public.lakes set lake_level_m = 400 where id = 'pgtap-etang'$$,
  '23514', null, 'a level alone is refused'
);
select lives_ok(
  $$update public.lakes
    set (lake_level_m, bounds, tiles_url) = (select 400, bounds, '/tiles/pgtap-etang' from public.lakes where id = 'neuchatel')
    where id = 'pgtap-etang'$$,
  'a water body receives its whole map later'
);

-- Names
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', '')$$, '23514', null, 'an empty name is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', repeat('x', 81))$$,
  '23514', null, 'a name of 81 characters is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', 'pgtap X ')$$,
  '23514', null, 'a name ending with a space is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', 'pgtap l''étang')$$,
  '23505', null, 'a name taken in other capitals is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', 'pgtap L''Etang')$$,
  '23505', null, 'a name taken with other accents is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', U&'pgtap \FF2C''Étang')$$,
  '23505', null, 'a name taken with a look-alike letter is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', U&'pgtap L\2019Étang')$$,
  '23505', null, 'a name taken with a curly apostrophe is refused'
);
select throws_ok(
  $$insert into public.lakes (id, name) values ('pgtap-x', 'pgtap  L''Étang')$$,
  '23505', null, 'a name taken with a repeated space is refused'
);

select * from finish();
rollback;
